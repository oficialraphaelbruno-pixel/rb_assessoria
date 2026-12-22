import { followupMessage, isLikelyMobile, outreachMessage, type OutreachLead } from "@/lib/outreach";
import { retornoProposta } from "@/lib/proposals";

/** Fila "Abordar hoje": retornos vencidos primeiro, depois leads novos até completar a meta do dia. */
export interface QueueLead extends OutreachLead { id: string; stage: string; priority: string | null; next_followup_at: string | null; created_at: string; instagram_url?: string | null; no_whatsapp?: boolean }

export const META_DIA = 10;
const rank = (p: string | null) => (p === "alta" ? 0 : p === "media" ? 1 : 2);

export function montarFila(leads: QueueLead[], hoje: string, feitosHoje: number, meta = META_DIA) {
  const usaveis = leads.filter((l) => !l.no_whatsapp && l.stage !== "fechado" && l.stage !== "perdido");
  const retornos = usaveis.filter((l) => l.next_followup_at && l.next_followup_at <= hoje)
    .sort((a, b) => a.next_followup_at!.localeCompare(b.next_followup_at!) || rank(a.priority) - rank(b.priority));
  const vagas = Math.max(0, meta - feitosHoje - retornos.length);
  const novos = usaveis.filter((l) => l.stage === "novo" && !l.next_followup_at && isLikelyMobile(l.phone))
    .sort((a, b) => rank(a.priority) - rank(b.priority) || b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
  return { retornos, novos: novos.slice(0, vagas), restantes: novos.length };
}

export function mensagemFila(l: QueueLead, sender: string, enviadas = 1) {
  const nome = (l.company || l.name).trim();
  if (l.stage === "novo") return outreachMessage(l, sender);
  if (l.stage === "contato") return followupMessage(l, sender, enviadas);
  if (l.stage === "proposta" || l.stage === "negociacao") return retornoProposta(nome, sender);
  return `Oi, tudo bem? Aqui é o ${sender}, da RB. Pensei no que você me contou sobre a ${nome} e queria entender melhor dois pontos para sugerir algo que faça sentido de verdade. Você tem uns 10 minutos esta semana? Me fala o melhor dia e horário para você.`;
}
