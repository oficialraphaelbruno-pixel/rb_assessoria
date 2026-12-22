import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { PageHeader, Panel } from "@/components/admin/page-header";
import { OutreachButton } from "@/components/admin/outreach-button";
import { ActionButton } from "@/components/admin/action-button";
import { queueOutcome } from "@/lib/admin/crm-actions";
import { META_DIA, mensagemFila, montarFila, type QueueLead } from "@/lib/queue";
import { dataBR, hojeSP } from "@/lib/proposals";
import { isLikelyMobile, outreachWhatsappLink } from "@/lib/outreach";
import { getSettings } from "@/lib/content";
import type { Sugestao } from "@/lib/captacao";
import { TERA } from "@/lib/tera/data";

type Row = QueueLead & { agent_suggestion: Sugestao | null };
const COLS = "id, name, company, city, segment, audience, phone, stage, priority, next_followup_at, created_at, instagram_url, no_whatsapp, agent_suggestion";
const ETAPA: Record<string, string> = { novo: "Primeiro contato", contato: "Retorno", qualificado: "Conversa em andamento", proposta: "Proposta enviada", negociacao: "Negociação" };

export default async function QueuePage() {
  await requireAdmin();
  const db = await createClient();
  const hoje = hojeSP();
  const [{ data: venc }, { data: novos }, { data: feitas }, settings] = await Promise.all([
    db.from("leads").select(COLS).lte("next_followup_at", hoje).eq("no_whatsapp", false).not("stage", "in", "(fechado,perdido)").order("next_followup_at").limit(60),
    db.from("leads").select(COLS).eq("stage", "novo").is("next_followup_at", null).eq("no_whatsapp", false).not("phone", "is", null).order("created_at", { ascending: false }).limit(2000),
    db.from("lead_activities").select("lead_id").eq("kind", "whatsapp").gte("created_at", `${hoje}T00:00:00-03:00`).limit(1000),
    getSettings(),
  ]);
  const feitos = new Set((feitas ?? []).map((a) => a.lead_id)).size;
  const sender = (settings.founder.name || "Raphael").split(" ")[0];
  const fila = montarFila([...(venc ?? []), ...(novos ?? [])] as unknown as Row[], hoje, feitos);
  const ids = fila.retornos.map((l) => l.id);
  const { data: hist } = ids.length ? await db.from("lead_activities").select("lead_id").eq("kind", "whatsapp").in("lead_id", ids).limit(1000) : { data: [] };
  const enviadas = (id: string) => (hist ?? []).filter((h) => h.lead_id === id).length;

  const item = (l0: QueueLead, k: number) => {
    const l = l0 as Row, n = enviadas(l.id);
    const msg = l.stage === "novo" && l.agent_suggestion ? l.agent_suggestion.mensagem : mensagemFila(l, sender, n);
    return (
      <li key={l.id} className="py-3">
        <details className="group" open={k === 0}>
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
            <span><span className="font-semibold">{l.company || l.name}</span><span className="block text-xs text-mist-600">{[l.segment, l.city, l.phone].filter(Boolean).join(", ")}</span></span>
            <span className="text-right text-xs text-mist-600">{ETAPA[l.stage] ?? l.stage}{l.next_followup_at && l.next_followup_at < hoje && <span className="block font-semibold text-amber-700">Atrasado desde {dataBR(l.next_followup_at)}</span>}</span>
          </summary>
          <div className="mt-3 space-y-3 rounded-xl bg-mist-50 p-4">
            {n >= 3 && <p className="text-sm text-amber-700">Você já mandou {n} mensagens para este contato. Melhor encerrar do que insistir.</p>}
            <OutreachButton key={msg} leadId={l.id} href={isLikelyMobile(l.phone) ? outreachWhatsappLink(l, msg) : null} message={msg} editable />
            <div className="flex flex-wrap gap-2 border-t border-mist-200 pt-3">
              <ActionButton action={queueOutcome.bind(null, l.id, "respondeu")}>Respondeu</ActionButton>
              <ActionButton action={queueOutcome.bind(null, l.id, "sem_interesse")} confirm="Encerrar este lead como sem interesse?">Sem interesse</ActionButton>
              <ActionButton action={queueOutcome.bind(null, l.id, "sem_whatsapp")}>Número sem WhatsApp</ActionButton>
              <ActionButton action={queueOutcome.bind(null, l.id, "pular")}>Pular por 7 dias</ActionButton>
            </div>
            <p className="flex flex-wrap gap-4 text-xs font-semibold text-teal-600">
              {l.company === TERA.nome && <Link href="/admin/modelos/tera-sushi" className="hover:underline">Material do Tera Sushi</Link>}
              <Link href={`/admin/captacao?lead=${l.id}`} className="hover:underline">Pedir sugestão ao agente</Link>
              <Link href={`/admin/propostas/nova?lead=${l.id}`} className="hover:underline">Criar proposta</Link>
              <Link href={`/admin/leads/${l.id}`} className="hover:underline">Abrir ficha</Link>
            </p>
          </div>
        </details>
      </li>
    );
  };

  return (
    <>
      <PageHeader title="Abordar hoje" description="Primeiro os retornos que venceram, depois contatos novos até completar 10 no dia. Ao abrir o WhatsApp pela lista, o envio fica registrado e o retorno é marcado para daqui a 3 dias."
        actions={<Link href="/admin/captacao" className="btn-dark px-4 py-2.5">Captar novos contatos</Link>} />
      <div className="mb-6" role="status">
        <p className="text-sm"><strong>{feitos}</strong> de {META_DIA} contatos abordados hoje</p>
        <div className="mt-2 h-2 max-w-md rounded-full bg-mist-200"><div className="h-2 rounded-full bg-turq-400" style={{ width: `${Math.min(100, (feitos / META_DIA) * 100)}%` }} /></div>
      </div>
      <div className="space-y-6">
        {fila.retornos.length > 0 && <Panel title={`Retornos (${fila.retornos.length})`}><ul className="divide-y divide-mist-100">{fila.retornos.map(item)}</ul></Panel>}
        <Panel title="Contatos novos">
          {fila.novos.length ? <ul className="divide-y divide-mist-100">{fila.novos.map((l, i) => item(l, fila.retornos.length ? i + 1 : i))}</ul>
            : <p className="text-sm text-mist-600">{fila.restantes ? "Meta de hoje cumprida, contando os retornos. Amanhã entram novos contatos." : "Não há contatos novos com celular. Use o agente de captação para trazer mais."}</p>}
          <p className="mt-4 text-xs text-mist-600">{fila.restantes} contatos novos com celular na base. Envie aos poucos: muitas mensagens iguais para quem não conhece você podem levar o WhatsApp a bloquear o número.</p>
        </Panel>
      </div>
    </>
  );
}
