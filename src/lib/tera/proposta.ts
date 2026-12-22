import { formatBRL, parseBRLToCents } from "@/lib/utils";

/**
 * Opções de proposta do Tera Sushi. VALORES e dicas de negociação não ficam no código (o repositório é público): vivem no
 * histórico do lead (lead_activities, só administradores), em texto legível.
 */
export type OpcaoId = "site" | "painel" | "completo";
export interface Valores { setup: number; minimo: number; mensal: number }
export type Tabela = Record<OpcaoId, Valores>;

export const OPCOES: { id: OpcaoId; nome: string; para: string; inclui: string[] }[] = [
  { id: "site", nome: "Só o site", para: "Para começar pequeno.", inclui: ["Site com cardápio e carrinho", "Pedido no WhatsApp", "Você atualiza preços e fotos"] },
  { id: "painel", nome: "Site e painel", para: "A principal: é o que a demonstração mostra.", inclui: ["Tudo de Só o site", "Pedidos por etapa", "Financeiro e clientes", "Login do restaurante e treino da equipe"] },
  { id: "completo", nome: "Site, painel e Instagram", para: "Se também quiserem divulgação. Soma o seu plano Start.", inclui: ["Tudo de Site e painel", "12 publicações por mês", "Gestão de tráfego e criativos", "ManyChat e relatório mensal"] },
];

export const PREFIXO = "Valores da proposta Tera Sushi";
const reais = (c: number) => formatBRL(c).replace(/\u00a0/g, " ");

export const opcaoValida = (v: string): v is OpcaoId => OPCOES.some((o) => o.id === v);

export function textoTabela(t: Tabela, escolhida: OpcaoId) {
  return [PREFIXO, ...OPCOES.map((o) => `${o.nome}: implantação ${reais(t[o.id].setup)}, mínimo ${reais(t[o.id].minimo)}, mensalidade ${reais(t[o.id].mensal)}`), `Opção escolhida: ${OPCOES.find((o) => o.id === escolhida)!.nome}`].join("\n");
}

export function lerTabela(texto: string | null | undefined): { tabela: Tabela; escolhida: OpcaoId } | null {
  if (!texto?.startsWith(PREFIXO)) return null;
  const linhas = texto.split("\n");
  const tabela = {} as Tabela;
  for (const o of OPCOES) {
    const m = linhas.find((l) => l.startsWith(`${o.nome}: `))?.match(/implantação R\$ ([\d.,]*\d), mínimo R\$ ([\d.,]*\d), mensalidade R\$ ([\d.,]*\d)/);
    if (!m) return null;
    const [setup, minimo, mensal] = m.slice(1).map((v) => parseBRLToCents(v) ?? 0);
    tabela[o.id] = { setup, minimo, mensal };
  }
  const nome = linhas.find((l) => l.startsWith("Opção escolhida: "))?.slice(17);
  return { tabela, escolhida: OPCOES.find((o) => o.nome === nome)?.id ?? "painel" };
}

/** Mensagem de oferta só com o que a opção inclui. */
export function ofertaTera(id: OpcaoId, { setup, mensal }: Pick<Valores, "setup" | "mensal">) {
  const painel = id !== "site";
  return [
    "Obrigado pelo tempo! Resumindo o que preparei para o Tera Sushi:",
    "*Site próprio*\nCardápio com fotos, busca, combos com escolha de molhos, taxa por bairro, retirada, horário e mapa. O pedido chega completo no WhatsApp, com endereço, pagamento e total.",
    painel && "*Painel do restaurante*\nPedidos por etapa (novo, em preparo, saiu, entregue), cardápio com preço editável e botão de esgotado, e lista de clientes com histórico.",
    painel && "*Financeiro*\nRecebido, despesas, quanto sobrou, ticket médio, formas de pagamento, pratos mais pedidos e bairros que mais compram.",
    id === "completo" && "*Instagram e anúncios*\n12 publicações por mês com legendas, gestão de tráfego com criativos, atendimento automático do Instagram para o WhatsApp e relatório mensal.",
    painel ? "*Comigo no dia a dia*\nEu coloco no ar, treino a equipe e fico no WhatsApp para ajustes." : "*Comigo no dia a dia*\nEu coloco no ar, atualizo preços e fotos quando vocês pedirem e fico no WhatsApp para ajustes.",
    `*Investimento*\nImplantação: ${setup ? reais(setup) : "[valor de implantação]"}, metade para começar e metade quando o site entrar no ar.\nMensalidade: ${mensal ? reais(mensal) : "[valor mensal]"}, a partir da entrada no ar, com permanência mínima de 3 meses.\nSem comissão por pedido.`,
    `O domínio fica no nome de vocês e é pago à parte${id === "completo" ? ", assim como a verba dos anúncios e a ferramenta de automação" : ""}. A proposta vale por 15 dias.`,
    "Faz sentido para vocês? Se sim, já combinamos a data para conferir preços e fotos.",
  ].filter(Boolean).join("\n\n");
}

export const PREFIXO_DICAS = "Como negociar o Tera Sushi";
/** Dicas ficam no histórico do lead, uma por linha: "Título: texto". */
export const lerDicas = (texto: string | null | undefined) => texto?.startsWith(PREFIXO_DICAS)
  ? texto.split("\n").slice(1).filter((l) => l.includes(": ")).map((l) => { const i = l.indexOf(": "); return [l.slice(0, i), l.slice(i + 2)]; }) : [];

export const MERCADO = "Referência de mercado: sistemas prontos de cardápio aparecem entre cerca de R$ 60 e R$ 390 por mês (Goomer, Cardápio Web, Anota AI), em comparativos e páginas de venda consultados em 22/12/2026. O preço do Yooga não é público nas fontes que achei. Confirme antes de citar para o cliente.";
