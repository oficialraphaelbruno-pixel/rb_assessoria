import menu from "./menu.json";

/**
 * Tera Sushi: dados públicos do cardápio (delivery.yooga.app/tera-sushi-delivery) lidos em 22/12/2026.
 * Preços em centavos. Antes de colocar no ar, confirmar tudo com o restaurante.
 */
export interface TeraGroup { n: string; min: number; max: number; o: [string, number][] }
export interface TeraItem { id: string; n: string; d?: string; p: number; promo?: number; img?: string; g?: TeraGroup[] }
export interface TeraCat { n: string; items: TeraItem[] }

export const TERA_MENU = menu.cats as unknown as TeraCat[];
export const TERA_BAIRROS = menu.bairros as unknown as [string, number][];

export const TERA = {
  nome: "Tera Sushi",
  frase: "Bonito, suculento e fresco",
  whatsapp: "553186086702",
  telefone: "(31) 8608-6702",
  endereco: "Rua Geraldo Teixeira da Costa, 1609, São Benedito, Santa Luzia, MG",
  cep: "33105-450",
  minimo: 3000,
  prazo: "até 90 minutos",
  pagamentos: ["Pix", "Cartão de crédito", "Cartão de débito", "Dinheiro"],
  cardapioAtual: "https://delivery.yooga.app/tera-sushi-delivery",
} as const;

/** Dia da semana (0 = domingo) → [abre, fecha] em minutos; null = fechado. */
export const TERA_HORARIOS: ([number, number] | null)[] = [
  [1080, 1380], null, [1080, 1380], [1080, 1380], [1080, 1380], [1080, 1410], [1080, 1410],
];
export const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const hora = (min: number) => `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, "0") : ""}`;

/** Situação da loja no horário de Brasília. */
export function situacao(now = new Date()): { aberto: boolean; texto: string; dia: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  const min = Number(p.hour) * 60 + Number(p.minute);
  const h = TERA_HORARIOS[dia];
  if (h && min >= h[0] && min < h[1]) return { aberto: true, texto: `Aberto até ${hora(h[1])}`, dia };
  if (h && min < h[0]) return { aberto: false, texto: `Abre hoje às ${hora(h[0])}`, dia };
  for (let i = 1; i <= 7; i++) {
    const d = (dia + i) % 7, prox = TERA_HORARIOS[d];
    if (prox) return { aberto: false, texto: `Abre ${i === 1 ? "amanhã" : DIAS[d].toLowerCase()} às ${hora(prox[0])}`, dia };
  }
  return { aberto: false, texto: "Fechado", dia };
}

export const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Quantidade escolhida por grupo e opção: sel[grupo][opção]. */
export type Selecao = number[][];
export const selecaoVazia = (i: TeraItem): Selecao => (i.g ?? []).map((g) => g.o.map(() => 0));
const soma = (a: number[]) => a.reduce((x, y) => x + y, 0);

export function precoUnitario(i: TeraItem, sel: Selecao) {
  return (i.promo ?? i.p) + (i.g ?? []).reduce((t, g, gi) => t + g.o.reduce((s, o, oi) => s + o[1] * (sel[gi]?.[oi] ?? 0), 0), 0);
}
/** Nome do primeiro grupo que ainda não atende o mínimo ou passou do máximo; null = pode adicionar. */
export function grupoPendente(i: TeraItem, sel: Selecao): string | null {
  const g = (i.g ?? []).find((x, gi) => { const n = soma(sel[gi] ?? []); return n < x.min || n > x.max; });
  return g?.n ?? null;
}
export function textoOpcoes(i: TeraItem, sel: Selecao): string[] {
  return (i.g ?? []).flatMap((g, gi) => {
    const esc = g.o.flatMap((o, oi) => { const q = sel[gi]?.[oi] ?? 0; return q ? [q > 1 ? `${q}x ${o[0]}` : o[0]] : []; });
    return esc.length ? [`${g.n}: ${esc.join(", ")}`] : [];
  });
}

export interface LinhaPedido { id: string; n: string; qtd: number; unit: number; opcoes: string[]; obs?: string }
export type StatusPedido = "novo" | "preparo" | "entrega" | "concluido" | "cancelado";
export interface Pedido {
  id: string; em: string; nome: string; telefone: string; tipo: "entrega" | "retirada"; bairro?: string; endereco?: string;
  pagamento: string; troco?: string; itens: LinhaPedido[]; taxa: number; status: StatusPedido; exemplo?: boolean;
}
export const subtotal = (l: LinhaPedido[]) => l.reduce((t, x) => t + x.qtd * x.unit, 0);
export const total = (p: Pick<Pedido, "itens" | "taxa">) => subtotal(p.itens) + p.taxa;

export function mensagemPedido(p: Pedido): string {
  return [
    `*Pedido ${p.id} | Tera Sushi*`, "",
    ...p.itens.flatMap((l) => [`${l.qtd}x ${l.n}: ${reais(l.qtd * l.unit)}`, ...l.opcoes.map((o) => `   ${o}`), ...(l.obs ? [`   Obs.: ${l.obs}`] : [])]),
    "", `Subtotal: ${reais(subtotal(p.itens))}`,
    ...(p.tipo === "entrega" ? [`Entrega (${p.bairro}): ${reais(p.taxa)}`] : []),
    `*Total: ${reais(total(p))}*`, "",
    `Nome: ${p.nome}`, `Telefone: ${p.telefone}`,
    p.tipo === "entrega" ? `Entregar em: ${p.endereco}, ${p.bairro}` : "Vou retirar no restaurante",
    `Pagamento: ${p.pagamento}${p.troco ? ` (troco para ${p.troco})` : ""}`,
  ].join("\n");
}

/** Chaves do navegador usadas na demonstração (o site e o painel conversam por aqui). */
export const LS = { carrinho: "tera-carrinho", pedidos: "tera-pedidos", ajustes: "tera-ajustes", despesas: "tera-despesas" } as const;
export type Ajustes = Record<string, { pausado?: boolean; preco?: number }>;
export function lerLS<T>(k: string, padrao: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : padrao; } catch { return padrao; }
}
export function gravarLS(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento: segue só na memória */ } }
/** Aplica pausa e preço definidos no painel. Preço alterado substitui também a promoção. */
export function aplicarAjustes(cats: TeraCat[], a: Ajustes): TeraCat[] {
  return cats.map((c) => ({ ...c, items: c.items.map((i) => { const x = a[i.id]; return x?.preco != null ? { ...i, p: x.preco, promo: undefined } : i; }) }));
}
