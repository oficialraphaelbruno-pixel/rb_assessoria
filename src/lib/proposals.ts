import { formatBRL } from "@/lib/utils";

/** Regras das propostas (funções puras: usadas no painel, na página do cliente e nos testes). */
export interface ProposalItem { nome: string; inclui: string[]; setup: number; mensal: number }
export type ProposalStatus = "rascunho" | "enviada" | "vista" | "aceita" | "recusada" | "cancelada";
export interface Proposal {
  id: string; number: number; token: string; lead_id: string | null; client_name: string; title: string; intro: string | null;
  items: ProposalItem[]; setup_cents: number; month_cents: number; min_months: number; conditions: string | null; valid_until: string;
  version: number; status: ProposalStatus; sent_at: string | null; first_viewed_at: string | null; views: number;
  accepted_at: string | null; accepted_name: string | null; declined_at: string | null; decline_reason: string | null; created_at: string;
}

export const PROPOSAL_STATUS: Record<ProposalStatus, { label: string; tone: string }> = {
  rascunho: { label: "Rascunho", tone: "bg-mist-100 text-mist-600" },
  enviada: { label: "Enviada", tone: "bg-sky-50 text-sky-700" },
  vista: { label: "Vista pelo cliente", tone: "bg-amber-50 text-amber-700" },
  aceita: { label: "Aceita", tone: "bg-emerald-50 text-emerald-700" },
  recusada: { label: "Recusada", tone: "bg-red-50 text-red-700" },
  cancelada: { label: "Cancelada", tone: "bg-mist-100 text-mist-600" },
};

export const hojeSP = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
export const somaDias = (dias: number, base = new Date()) => new Date(base.getTime() + dias * 864e5).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

export const CONDICOES_PADRAO = `A verba de anúncios e as licenças de ferramentas de terceiros são pagas à parte, direto às plataformas.
O trabalho começa depois do envio dos materiais e acessos necessários.
Ao aceitar, você confirma as entregas e os valores desta página. A RB entra em contato para combinar a forma de pagamento e a data de início.`;

export function totais(items: ProposalItem[]) {
  return { setup: items.reduce((s, i) => s + i.setup, 0), mensal: items.reduce((s, i) => s + i.mensal, 0) };
}

const MAX = 100_000_000;
const inteiro = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= MAX;

/** Valida o que veio do formulário. Lança Error com mensagem para a tela. */
export function limparItens(raw: unknown): ProposalItem[] {
  if (!Array.isArray(raw) || !raw.length) throw new Error("Escolha pelo menos um item.");
  if (raw.length > 12) throw new Error("Use no máximo 12 itens.");
  return raw.map((r) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const nome = String(o.nome ?? "").trim().slice(0, 120);
    if (!nome) throw new Error("Todo item precisa de um nome.");
    if (!inteiro(o.setup) || !inteiro(o.mensal)) throw new Error(`Confira os valores de “${nome}”.`);
    if (!o.setup && !o.mensal) throw new Error(`“${nome}” está sem valor.`);
    const inclui = (Array.isArray(o.inclui) ? o.inclui : []).map((s) => String(s).trim().slice(0, 200)).filter(Boolean).slice(0, 20);
    return { nome, inclui, setup: o.setup as number, mensal: o.mensal as number };
  });
}

export const vencida = (p: Pick<Proposal, "valid_until">, hoje = hojeSP()) => p.valid_until < hoje;
export const podeResponder = (p: Pick<Proposal, "status" | "valid_until">, hoje = hojeSP()) => (p.status === "enviada" || p.status === "vista") && !vencida(p, hoje);
export const editavel = (s: ProposalStatus) => s !== "aceita" && s !== "cancelada";

export const dataBR = (d: string) => d.slice(0, 10).split("-").reverse().join("/");

export function resumoValores(setup: number, mensal: number) {
  const partes = [setup ? `${formatBRL(setup)} de implantação` : "", mensal ? `${formatBRL(mensal)} por mês` : ""].filter(Boolean);
  return partes.join(" + ").replace(/\u00a0/g, " ");
}

/** Mensagem do WhatsApp com o link. O valor fica só na página, para o cliente ver junto com as entregas. */
export function mensagemProposta(p: Pick<Proposal, "client_name" | "valid_until">, url: string, sender = "Raphael") {
  return `Oi! Aqui é o ${sender}, da RB. Preparei a proposta para ${p.client_name}, com as entregas e os valores:\n${url}\n\nEla vale até ${dataBR(p.valid_until)}. Dá para aceitar pela própria página. Se quiser ajustar algo, me chama por aqui.`;
}

export function retornoProposta(nome: string, sender = "Raphael") {
  return `Oi! Aqui é o ${sender}, da RB. Conseguiu ver a proposta que enviei para ${nome}? Se tiver dúvida ou quiser ajustar algum ponto, me fala por aqui que eu resolvo.`;
}
