"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseSheet, readUploadSheets, type ClientRow, type LeadRow, type RowError, type SheetKind } from "@/lib/spreadsheet";
import { syncLeadToResend } from "@/lib/resend";

export interface ImportResult {
  ok: boolean; error?: string; message?: string; imported?: boolean;
  total?: number; valid?: number; created?: number; updated?: number; skipped?: number;
  errors?: RowError[]; warnings?: RowError[]; duplicates?: { row: number; sheet?: string; name: string }[];
  sheets?: { name: string; rows: number }[]; extraColumns?: string[];
}

const digits = (s: string | null) => (s ?? "").replace(/\D/g, "").slice(-11);
const normName = (s: string | null) => (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const MAX_ROWS = 3000;
const CHUNK = 200;

type Planned = { line: number; sheet?: string; id: string | null; data: LeadRow | ClientRow };

export async function importSpreadsheet(kind: SheetKind, _prev: ImportResult | null, fd: FormData): Promise<ImportResult> {
  const staff = await requireAdmin();
  const mode = String(fd.get("mode")) === "importar" ? "importar" : "validar";
  const onDuplicate = String(fd.get("duplicates")) === "atualizar" ? "atualizar" : "ignorar";
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { ok: false, error: "Selecione a planilha (.xlsx ou .csv)." };
  if (file.size > 8 * 1024 * 1024) return { ok: false, error: "Arquivo maior que 8 MB." };

  // Lê todas as abas com dados e junta
  const rows: { line: number; sheet?: string; data: LeadRow | ClientRow }[] = [];
  const errors: RowError[] = [];
  const warnings: RowError[] = [];
  const sheets: { name: string; rows: number }[] = [];
  const extra = new Set<string>();
  try {
    for (const s of await readUploadSheets(file)) {
      const parsed = kind === "leads" ? parseSheet("leads", s.table, s.sheet || undefined) : parseSheet("clientes", s.table, s.sheet || undefined);
      rows.push(...parsed.rows); errors.push(...parsed.errors); warnings.push(...parsed.warnings);
      parsed.unknownHeaders.forEach((h) => extra.add(h));
      sheets.push({ name: s.sheet || file.name, rows: parsed.rows.length + parsed.errors.length });
    }
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  if (rows.length > MAX_ROWS) return { ok: false, error: `Máximo de ${MAX_ROWS} linhas por importação (o arquivo tem ${rows.length}). Divida em partes.` };

  const db = await createClient();
  const table = kind === "leads" ? "leads" : "crm_clients";
  const { data: existing } = await db.from(table).select("id, name, email, phone, city").limit(50000);
  const byEmail = new Map<string, string>(), byPhone = new Map<string, string>(), byName = new Map<string, string>();
  (existing ?? []).forEach((e) => {
    if (e.email) byEmail.set(String(e.email).toLowerCase(), e.id);
    const p = digits(e.phone); if (p.length >= 10) byPhone.set(p, e.id);
    byName.set(`${normName(e.name)}|${normName(e.city)}`, e.id);
  });

  const seen = new Set<string>();
  const duplicates: ImportResult["duplicates"] = [];
  const plan: Planned[] = [];
  for (const r of rows) {
    const p = digits(r.data.phone);
    const nameKey = `${normName(r.data.name)}|${normName(r.data.city)}`;
    const keys = [r.data.email && `e:${r.data.email}`, p.length >= 10 && `p:${p}`, `n:${nameKey}`].filter(Boolean) as string[];
    if (keys.some((k) => seen.has(k))) { warnings.push({ row: r.line, sheet: r.sheet, message: `${r.data.name}: repetido na própria planilha (mantida a primeira ocorrência)` }); continue; }
    keys.forEach((k) => seen.add(k));
    const id = (r.data.email && byEmail.get(r.data.email)) || (p.length >= 10 && byPhone.get(p)) || byName.get(nameKey) || null;
    if (id) duplicates.push({ row: r.line, sheet: r.sheet, name: r.data.name });
    plan.push({ line: r.line, sheet: r.sheet, id, data: r.data });
  }

  const sortRows = (a: RowError, b: RowError) => (a.sheet ?? "").localeCompare(b.sheet ?? "") || a.row - b.row;
  const summary = {
    total: rows.length + errors.length, valid: plan.length, errors: errors.sort(sortRows), warnings: warnings.sort(sortRows),
    duplicates, sheets, extraColumns: [...extra],
  };
  if (mode === "validar") {
    const novos = plan.filter((p) => !p.id).length;
    return { ok: true, ...summary, message: `${novos} novo(s) prontos para importar${duplicates.length ? `, ${duplicates.length} já existem no sistema` : ""}${errors.length ? `, ${errors.length} linha(s) com erro (serão ignoradas)` : ""}.` };
  }

  let created = 0, updated = 0, skipped = 0;
  const now = new Date().toISOString();
  const toLeadRow = (d: LeadRow) => ({
    name: d.name, company: d.company, email: d.email, phone: d.phone, city: d.city, service: d.service, source: d.source, stage: d.stage,
    estimated_value_cents: d.estimated_value_cents, next_followup_at: d.next_followup_at, notes: d.notes,
    segment: d.segment, priority: d.priority, instagram_url: d.instagram_url,
    ...(d.audience ? { audience: d.audience } : {}),
    ...(d.consent ? { consent: true, consent_at: now, consent_text: "Consentimento informado na importação de planilha pela equipe." } : {}),
    ...(d.marketing_consent ? { marketing_consent: true, marketing_consent_at: now } : {}),
  });
  const toRow = (d: LeadRow | ClientRow): Record<string, unknown> => (kind === "leads" ? toLeadRow(d as LeadRow) : { ...(d as ClientRow) });

  // Novos: inserção em lotes
  const inserts = plan.filter((p) => !p.id);
  for (let i = 0; i < inserts.length; i += CHUNK) {
    const batch = inserts.slice(i, i + CHUNK);
    const sel = kind === "leads" ? "id, name, email, company, service, audience, marketing_consent" : "id";
    const { data, error } = await db.from(table).insert(batch.map((p) => toRow(p.data))).select(sel);
    if (error) {
      // se o lote falhar, tenta linha a linha para identificar o problema
      for (const p of batch) {
        const { error: e1 } = await db.from(table).insert(toRow(p.data));
        if (e1) errors.push({ row: p.line, sheet: p.sheet, message: "falha ao gravar" }); else created++;
      }
      continue;
    }
    created += data?.length ?? 0;
    if (kind === "leads") {
      for (const l of (data ?? []) as unknown as { id: string; name: string; email: string | null; company: string | null; service: string | null; audience: string; marketing_consent: boolean }[]) {
        if (l.marketing_consent) await syncLeadToResend(db, l).catch(() => null);
      }
    }
  }
  // Existentes: atualizar ou ignorar
  for (const p of plan.filter((x) => x.id)) {
    if (onDuplicate === "ignorar") { skipped++; continue; }
    const { error } = await db.from(table).update(toRow(p.data)).eq("id", p.id!);
    if (error) errors.push({ row: p.line, sheet: p.sheet, message: "falha ao atualizar" }); else updated++;
  }

  await db.from("audit_log").insert({ actor: staff.id, action: "import", entity: table, details: { file: file.name.slice(0, 120), sheets: sheets.map((s) => s.name), created, updated, skipped, errors: errors.length } });
  revalidatePath(kind === "leads" ? "/admin/leads" : "/admin/clientes");
  return { ok: true, imported: true, ...summary, errors: errors.sort(sortRows), created, updated, skipped,
    message: `Importação concluída: ${created} novo(s), ${updated} atualizado(s), ${skipped} ignorado(s) por já existirem${errors.length ? `, ${errors.length} linha(s) com erro` : ""}.` };
}
