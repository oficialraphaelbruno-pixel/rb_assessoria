import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/db/admin";
import { ipHash, sameOrigin } from "@/lib/security";
import { sendAdminEmail } from "@/lib/notify";
import { podeResponder, resumoValores, hojeSP, somaDias } from "@/lib/proposals";

export const dynamic = "force-dynamic";

const corpo = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("ver") }),
  z.object({ acao: z.literal("aceitar"), nome: z.string().trim().min(3).max(120), versao: z.number().int(), concordo: z.literal(true) }),
  z.object({ acao: z.literal("recusar"), motivo: z.string().trim().max(600).optional().default("") }),
]);

/** Visita, aceite e recusa da proposta pelo cliente. O aceite registra a decisão; não cobra nem dá baixa em nada. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!(await sameOrigin())) return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  const { token } = await params;
  const p = corpo.safeParse(await req.json().catch(() => null));
  if (!/^[0-9a-f]{48}$/.test(token) || !p.success) return NextResponse.json({ error: "Confira o nome e a confirmação." }, { status: 400 });
  const db = createAdminClient();
  if (!db) return NextResponse.json({ error: "Serviço indisponível. Fale pelo WhatsApp." }, { status: 503 });
  const hash = await ipHash();
  const { data: ok } = await db.rpc("hit_rate_limit", { p_bucket: `proposta:${hash}`, p_limit: 40, p_window_seconds: 600 });
  if (ok === false) return NextResponse.json({ error: "Muitas tentativas. Aguarde alguns minutos." }, { status: 429 });

  const { data: prop } = await db.from("proposals").select("*").eq("token", token).in("status", ["enviada", "vista", "aceita", "recusada"]).maybeSingle();
  if (!prop) return NextResponse.json({ error: "Proposta não encontrada." }, { status: 404 });
  const agora = new Date().toISOString(), link = `/admin/propostas/${prop.id}`;

  if (p.data.acao === "ver") {
    if (prop.status === "enviada") {
      const { data: novo } = await db.from("proposals").update({ status: "vista", first_viewed_at: prop.first_viewed_at ?? agora, views: prop.views + 1 }).eq("id", prop.id).eq("status", "enviada").select("id");
      if (novo?.length && !prop.first_viewed_at) await db.from("notifications").insert({ kind: "proposal", title: `${prop.client_name} abriu a proposta`, body: `Proposta nº ${prop.number}`, link });
    } else await db.from("proposals").update({ views: prop.views + 1 }).eq("id", prop.id);
    return NextResponse.json({ ok: true });
  }

  if (!podeResponder(prop)) return NextResponse.json({ error: "Esta proposta já foi respondida ou venceu. Fale com a RB pelo WhatsApp." }, { status: 409 });
  const aceite = p.data.acao === "aceitar";
  if (p.data.acao === "aceitar" && p.data.versao !== prop.version) return NextResponse.json({ error: "A proposta foi atualizada. Recarregue a página para ver a versão atual." }, { status: 409 });
  const row = p.data.acao === "aceitar"
    ? { status: "aceita", accepted_at: agora, accepted_name: p.data.nome, accepted_ip_hash: hash }
    : { status: "recusada", declined_at: agora, decline_reason: p.data.motivo || null };
  // grava só se nada mudou desde a leitura (versão, status e validade)
  const { data: feito, error } = await db.from("proposals").update(row).eq("id", prop.id).eq("version", prop.version).in("status", ["enviada", "vista"]).gte("valid_until", hojeSP()).select("id");
  if (error || !feito?.length) return NextResponse.json({ error: "Não foi possível registrar. Recarregue a página e tente de novo." }, { status: 409 });

  const valores = resumoValores(prop.setup_cents, prop.month_cents);
  const titulo = aceite ? `${prop.client_name} aceitou a proposta` : `${prop.client_name} recusou a proposta`;
  const detalhe = p.data.acao === "aceitar" ? `Nº ${prop.number}: ${valores}. Aceite de ${p.data.nome}.` : `Nº ${prop.number}. ${p.data.motivo || "Sem motivo informado."}`;
  if (prop.lead_id) {
    await db.from("leads").update({ stage: "negociacao", next_followup_at: aceite ? hojeSP() : somaDias(1) }).eq("id", prop.lead_id);
    await db.from("lead_activities").insert({ lead_id: prop.lead_id, kind: "proposta", content: `${titulo}. ${detalhe}` });
  }
  await db.from("notifications").insert({ kind: "proposal", title: titulo, body: detalhe.slice(0, 300), link });
  await sendAdminEmail(titulo, { Proposta: `Nº ${prop.number}`, Valores: valores, Detalhe: detalhe }, link);
  return NextResponse.json({ ok: true });
}
