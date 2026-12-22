"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { CONTENT_TAG } from "@/lib/db/public";
import { hojeSP, limparItens, resumoValores, somaDias, totais, type ProposalItem } from "@/lib/proposals";
import { UUID } from "./parse";
import type { ActionResult } from "./actions";

export interface ProposalInput { leadId: string | null; clientName: string; title: string; intro: string; items: ProposalItem[]; minMonths: number; validUntil: string; conditions: string }

export async function saveProposal(id: string | null, input: ProposalInput): Promise<ActionResult> {
  const staff = await requireAdmin();
  if ((id && !UUID.test(id)) || (input.leadId && !UUID.test(input.leadId))) return { ok: false, error: "Registro inválido." };
  const client_name = String(input.clientName ?? "").trim().slice(0, 160), title = String(input.title ?? "").trim().slice(0, 160);
  if (client_name.length < 2) return { ok: false, error: "Informe o nome do cliente." };
  if (!title) return { ok: false, error: "Dê um título para a proposta." };
  let items: ProposalItem[];
  try { items = limparItens(input.items); } catch (e) { return { ok: false, error: (e as Error).message }; }
  const valid_until = String(input.validUntil ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valid_until) || valid_until < hojeSP()) return { ok: false, error: "A validade precisa ser de hoje em diante." };
  const min_months = Number(input.minMonths);
  if (!Number.isInteger(min_months) || min_months < 0 || min_months > 36) return { ok: false, error: "Permanência mínima: de 0 a 36 meses." };
  const t = totais(items);
  const row = { client_name, title, intro: String(input.intro ?? "").trim().slice(0, 2000) || null, items, setup_cents: t.setup, month_cents: t.mensal, min_months, valid_until, conditions: String(input.conditions ?? "").trim().slice(0, 4000) || null };
  const db = await createClient();
  let saved: string;
  if (id) {
    const { data: cur } = await db.from("proposals").select("version, status").eq("id", id).maybeSingle();
    if (!cur) return { ok: false, error: "Proposta não encontrada." };
    // o filtro de status e versão impede alterar uma proposta aceita entre a leitura e a gravação
    const { data, error } = await db.from("proposals").update({ ...row, version: cur.version + 1, ...(cur.status === "recusada" ? { status: "rascunho" } : {}) })
      .eq("id", id).eq("version", cur.version).not("status", "in", "(aceita,cancelada)").select("id");
    if (error || !data?.length) return { ok: false, error: "Esta proposta já foi aceita ou cancelada. Crie uma nova." };
    saved = id;
  } else {
    const { data, error } = await db.from("proposals").insert({ ...row, lead_id: input.leadId, token: randomBytes(24).toString("hex"), created_by: staff.id }).select("id").single();
    if (error || !data) return { ok: false, error: "Não foi possível salvar." };
    saved = data.id;
  }
  await db.from("audit_log").insert({ actor: staff.id, action: id ? "update" : "create", entity: "proposals", entity_id: saved });
  revalidatePath("/admin/propostas"); revalidatePath(`/admin/propostas/${saved}`);
  return { ok: true, id: saved, message: "Proposta salva." };
}

/** Libera o link para o cliente e atualiza o lead. */
export async function sendProposal(id: string): Promise<ActionResult> {
  const staff = await requireAdmin();
  if (!UUID.test(id)) return { ok: false, error: "Proposta inválida." };
  const db = await createClient();
  const { data: p } = await db.from("proposals").select("*").eq("id", id).maybeSingle();
  if (!p) return { ok: false, error: "Proposta não encontrada." };
  if (p.valid_until < hojeSP()) return { ok: false, error: "A validade já passou. Ajuste a data antes de enviar." };
  if (p.status !== "rascunho") return { ok: true, message: "O link já está liberado." };
  const { data: ok, error } = await db.from("proposals").update({ status: "enviada", sent_at: new Date().toISOString() }).eq("id", id).eq("status", "rascunho").select("id");
  if (error || !ok?.length) return { ok: false, error: "Não foi possível liberar o link." };
  if (p.lead_id) {
    const { data: lead } = await db.from("leads").select("stage").eq("id", p.lead_id).maybeSingle();
    await db.from("leads").update({
      ...(lead && !["negociacao", "fechado"].includes(lead.stage) ? { stage: "proposta" } : {}),
      estimated_value_cents: p.setup_cents + 12 * p.month_cents, next_followup_at: somaDias(3),
    }).eq("id", p.lead_id);
    await db.from("lead_activities").insert({ lead_id: p.lead_id, kind: "proposta", content: `Proposta nº ${p.number} enviada: ${resumoValores(p.setup_cents, p.month_cents)}.`, created_by: staff.id });
    revalidatePath(`/admin/leads/${p.lead_id}`);
  }
  await db.from("audit_log").insert({ actor: staff.id, action: "send", entity: "proposals", entity_id: id });
  revalidatePath("/admin/propostas"); revalidatePath(`/admin/propostas/${id}`); revalidatePath("/admin/leads"); revalidatePath("/admin/abordar");
  return { ok: true, message: "Link liberado. O retorno ficou marcado para daqui a 3 dias." };
}

export async function cancelProposal(id: string): Promise<ActionResult> {
  const staff = await requireAdmin();
  if (!UUID.test(id)) return { ok: false, error: "Proposta inválida." };
  const db = await createClient();
  const { data, error } = await db.from("proposals").update({ status: "cancelada" }).eq("id", id).neq("status", "aceita").select("id");
  if (error || !data?.length) return { ok: false, error: "Uma proposta aceita não pode ser cancelada por aqui." };
  await db.from("audit_log").insert({ actor: staff.id, action: "cancel", entity: "proposals", entity_id: id });
  revalidatePath("/admin/propostas"); revalidatePath(`/admin/propostas/${id}`);
  return { ok: true, message: "Proposta cancelada. O link parou de funcionar." };
}

/** Mostra ou esconde no site (/planos) o preço sugerido de um plano mensal. */
export async function publishPlanPrice(itemId: string, show: boolean): Promise<ActionResult> {
  const staff = await requireAdmin();
  if (!UUID.test(itemId)) return { ok: false, error: "Item inválido." };
  const db = await createClient();
  const { data: i } = await db.from("price_items").select("plan_id, month_cents, setup_cents").eq("id", itemId).maybeSingle();
  if (!i?.plan_id) return { ok: false, error: "Este item não está ligado a um plano do site." };
  const { error } = await db.from("plans").update(show ? { price_cents: i.month_cents, setup_cents: i.setup_cents || null } : { price_cents: null, setup_cents: null }).eq("id", i.plan_id);
  if (error) return { ok: false, error: "Não foi possível atualizar o site." };
  await db.from("audit_log").insert({ actor: staff.id, action: show ? "publish_price" : "hide_price", entity: "plans", entity_id: i.plan_id });
  revalidateTag(CONTENT_TAG); revalidatePath("/admin/precos"); revalidatePath("/admin/planos");
  return { ok: true, message: show ? "Preço no ar." : "Voltou para “Sob consulta”." };
}
