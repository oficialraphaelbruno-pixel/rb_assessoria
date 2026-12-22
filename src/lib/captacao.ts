import { outreachKind, outreachMessage, type OutreachLead } from "@/lib/outreach";
import { dataBR } from "@/lib/proposals";
import { formatBRL } from "@/lib/utils";

/** Agente de captação: partes que não dependem da IA (leitura do texto, limites de preço e prompt do PDF). */
export interface Contato { nome: string; telefone: string | null; cidade: string | null; segmento: string | null; endereco: string | null; site: string | null; instagram: string | null; nota: string | null }
export interface PriceItem { id: string; kind: "mensal" | "projeto"; name: string; summary: string | null; includes: string[]; setup_cents: number | null; month_cents: number | null; min_setup_cents: number | null; min_month_cents: number | null }
export interface Sugestao {
  itemId: string; servico: string; motivo: string; depois: string | null; mensagem: string; objecao: string | null;
  setup: number; mensal: number;
  desconto: { sobre: "implantacao" | "primeira_mensalidade"; de: number; por: number; ate: string; motivo: string } | null;
  geradaEm: string; comIA: boolean;
}

export const TEL = /(?:\+?55\s*)?\(?\b\d{2}\)?[\s.-]*9?\s?\d{4}[\s.-]?\d{4}\b/g;
const digitos = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");
export const telBase = (s: string | null | undefined) => { const d = digitos(s); return d.length > 11 && d.startsWith("55") ? d.slice(2) : d; };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

const HOSTS_GOOGLE = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|share\.google|([a-z0-9-]+\.)?google\.com(\.br)?)$/i;
export function linkGoogle(texto: string): string | null {
  for (const m of texto.match(/https:\/\/[^\s<>"']+/g) ?? []) {
    try { const u = new URL(m); if (HOSTS_GOOGLE.test(u.hostname)) return u.toString(); } catch { /* ignora */ }
  }
  return null;
}
export const hostGoogle = (u: URL) => u.protocol === "https:" && HOSTS_GOOGLE.test(u.hostname);

/** Lê o que dá do endereço: nome da empresa (…/maps/place/Nome) ou o termo pesquisado. */
export function lerLinkGoogle(link: string): { nome?: string; busca?: string } {
  let u: URL; try { u = new URL(link); } catch { return {}; }
  const limpar = (s: string) => { try { return decodeURIComponent(s.replace(/\+/g, " ")).trim().slice(0, 160); } catch { return ""; } };
  const place = u.pathname.match(/\/maps\/place\/([^/@]+)/);
  if (place) { const nome = limpar(place[1]); if (nome && !/^-?\d/.test(nome)) return { nome }; }
  const busca = u.pathname.match(/\/maps\/search\/([^/@]+)/);
  if (busca) return { busca: limpar(busca[1]) };
  const q = u.searchParams.get("q") || u.searchParams.get("query");
  return q ? { busca: q.slice(0, 160) } : {};
}

const txt = (v: unknown, max: number) => { const s = typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : ""; return s && !/^(null|n\/a|nao informado|não informado|-)$/i.test(s) ? s : null; };

/** Só aceita o que está de fato no texto colado: a IA não pode inventar empresa nem telefone. */
export function validarContatos(raw: unknown, texto: string): Contato[] {
  if (!Array.isArray(raw)) return [];
  const base = norm(texto), nums = new Set((texto.match(TEL) ?? []).map(telBase)), vistos = new Set<string>();
  const contido = (v: string | null) => (v && base.includes(norm(v)) ? v : null);
  const out: Contato[] = [];
  for (const r of raw.slice(0, 60)) {
    const o = (r ?? {}) as Record<string, unknown>;
    const nome = contido(txt(o.nome, 120));
    if (!nome || nome.length < 2) continue;
    const t = txt(o.telefone, 30), telefone = t && nums.has(telBase(t)) ? t : null;
    const chave = telefone ? telBase(telefone) : norm(nome);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const ig = contido(txt(o.instagram, 120));
    out.push({ nome, telefone, cidade: contido(txt(o.cidade, 80)), segmento: txt(o.segmento, 80), endereco: contido(txt(o.endereco, 200)), site: contido(txt(o.site, 200)), instagram: ig, nota: contido(txt(o.nota, 40)) });
  }
  return out;
}

/** Leitura simples, para quando a IA estiver fora: cada telefone vira um contato com o nome logo acima. */
export function extrairSemIA(texto: string): Contato[] {
  const linhas = texto.split("\n").map((l) => l.trim()).filter(Boolean), raw: unknown[] = [];
  let ultimo = -1;
  linhas.forEach((l, i) => {
    const tel = l.match(TEL)?.[0];
    if (!tel) return;
    const bloco = linhas.slice(ultimo + 1, i), antes = l.slice(0, l.indexOf(tel)).replace(/[·|\-–:,\s]+$/, "");
    const avaliacao = bloco.findIndex((b) => /^\d[.,]\d/.test(b));
    const nome = (avaliacao > 0 ? bloco[avaliacao - 1] : bloco.slice(-4).find((b) => /[a-zà-ú]{3}/i.test(b) && !/^(aberto|fechado|fecha|abre|rota|site|telefone|ligar|salvar|endere|hor[aá]rio)/i.test(b))) ?? antes;
    raw.push({ nome, telefone: tel, nota: avaliacao >= 0 ? bloco[avaliacao].match(/^\d[.,]\d\s*(\([\d.]+\))?/)?.[0] : null });
    ultimo = i;
  });
  return validarContatos(raw, texto);
}

export function lerJson(texto: string): unknown {
  const a = texto.search(/[[{]/); if (a < 0) return null;
  const b = Math.max(texto.lastIndexOf("]"), texto.lastIndexOf("}"));
  try { return JSON.parse(texto.slice(a, b + 1)); } catch { return null; }
}

const PADRAO: Record<ReturnType<typeof outreachKind>, RegExp> = { barbearia: /agend/i, beleza: /agend/i, olhar_unhas: /agend/i, estetica: /agend/i, restaurante: /pedido|restaurante|card[aá]pio/i, escolinha: /escolinha/i, clube: /clube/i, geral: /site/i };

const arred = (c: number) => Math.round(c / 1000) * 1000; // de R$ 10 em R$ 10

/** Desconto só sobre a implantação (ou a 1ª mensalidade) e nunca abaixo do mínimo cadastrado. */
export function calcularDesconto(item: PriceItem, pct: number, motivo: string, ate: string): Sugestao["desconto"] {
  if (!(pct > 0)) return null;
  const sobre = item.setup_cents ? "implantacao" as const : "primeira_mensalidade" as const;
  const de = (sobre === "implantacao" ? item.setup_cents : item.month_cents) ?? 0;
  const minimo = sobre === "implantacao" ? item.min_setup_cents : item.min_month_cents;
  if (!de || minimo == null) return null; // sem mínimo cadastrado, sem desconto
  const por = Math.max(minimo, arred(de * (1 - Math.min(pct, 30) / 100)));
  return por < de ? { sobre, de, por, ate, motivo: motivo.slice(0, 300) } : null;
}

const PROMESSA = /garant|se paga|retorno (financeiro|garantido|r[aá]pido)|dobrar|triplicar|100%/i;
const DATA = /\d|janeiro|fevereiro|mar[cç]o|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|v[aá]lid/i;
/** Texto da IA para o painel: descarta o que tiver promessa, data ou número inventado. */
const seguro = (v: unknown, re: RegExp) => { const t = txt(v, 500); return t && !re.test(t) ? t : null; };

/** Junta a resposta da IA com as regras da casa. Sem IA (raw nulo), usa o modelo do segmento. */
export function montarSugestao(raw: unknown, lead: OutreachLead, itens: PriceItem[], sender: string, ate: string): Sugestao | null {
  if (!itens.length) return null;
  const o = (raw ?? {}) as Record<string, unknown>;
  const kind = outreachKind(lead);
  const item = itens.find((i) => i.id === o.item_id) ?? itens.find((i) => PADRAO[kind].test(i.name)) ?? itens.find((i) => /site/i.test(i.name)) ?? itens[0];
  const outro = itens.find((i) => i.id === o.depois_id && i.id !== item.id);
  const msg = typeof o.mensagem === "string" ? o.mensagem.trim() : "";
  // na primeira mensagem não entram preço, promessa nem campo sem preencher
  const boa = msg.length >= 60 && msg.length <= 1000 && !/R\$|garant|\[|\{|100%/i.test(msg) && lead.company !== "Tera Sushi";
  return {
    itemId: item.id, servico: item.name, motivo: seguro(o.motivo, PROMESSA) ?? item.summary ?? "Serviço mais pedido para este segmento.", depois: outro?.name ?? null,
    mensagem: boa ? msg : outreachMessage(lead, sender), objecao: seguro(o.objecao, PROMESSA),
    setup: item.setup_cents ?? 0, mensal: item.month_cents ?? 0,
    desconto: raw ? calcularDesconto(item, Number(o.desconto_pct) || 0, seguro(o.desconto_motivo, DATA) ?? "Condição para quem decidir dentro do prazo.", ate) : null,
    geradaEm: new Date().toISOString(), comIA: !!raw,
  };
}

const r = (c: number) => formatBRL(c).replace(/\u00a0/g, " ");
export function textoDesconto(d: NonNullable<Sugestao["desconto"]>) {
  return `${d.sobre === "implantacao" ? "Implantação" : "Primeira mensalidade"} de ${r(d.de)} por ${r(d.por)}, fechando até ${dataBR(d.ate)}.`;
}

/** Prompt para colar no Claude e receber o PDF de apresentação. */
export function promptPdf(p: { nome: string; cidade?: string | null; segmento?: string | null; instagram?: string | null; notas?: string | null; s: Sugestao; inclui: string[]; contato: { whatsapp: string; email: string; instagram: string }; comValores: boolean; comDesconto: boolean }) {
  const { s } = p;
  const valores = [s.setup ? `Implantação: ${r(s.setup)}` : "", s.mensal ? `Mensalidade: ${r(s.mensal)}` : "", p.comDesconto && s.desconto ? `Condição especial: ${textoDesconto(s.desconto)}` : ""].filter(Boolean);
  return `Crie um PDF de apresentação comercial da RB Assessoria & Comunicação para enviar pelo WhatsApp. Se a skill "proposta-comercial-rb" estiver disponível, siga o estilo dela.

CLIENTE
Nome: ${p.nome}
${[p.segmento ? `Segmento: ${p.segmento}` : "", p.cidade ? `Cidade: ${p.cidade}` : "", p.instagram ? `Instagram: ${p.instagram}` : "", p.notas ? `Observações: ${p.notas.slice(0, 600)}` : ""].filter(Boolean).join("\n") || "Sem outros dados."}

O QUE OFERECER
Serviço: ${s.servico}
Por que faz sentido: ${s.motivo}
Entregas:
${p.inclui.map((i) => `- ${i}`).join("\n") || "- Definir com base no serviço acima"}
${s.depois ? `Próximo passo possível, só citar no fim: ${s.depois}\n` : ""}
${p.comValores && valores.length ? `INVESTIMENTO\n${valores.join("\n")}\nVerba de anúncios e licenças de terceiros são pagas à parte.` : "INVESTIMENTO\nNão coloque valores. Convide para uma conversa de 10 minutos."}

ESTRUTURA (formato 16:9, 5 a 6 páginas)
1. Capa com o nome do cliente
2. A oportunidade, com base só nos dados acima
3. O que a RB vai entregar
4. Como funciona, em 3 passos: diagnóstico, produção e acompanhamento
5. ${p.comValores ? "Investimento" : "Próximo passo"}
6. Contato

REGRAS
- Português do Brasil, frases curtas, sem jargão.
- Não invente números, resultados, depoimentos nem problemas do cliente. Se faltar um dado, deixe de fora.
- Não prometa seguidores, vendas nem posição no Google.
- Cores da RB: #0D3845, #265A69, #13A09B, #34B4B2 e branco. Fonte Montserrat nos títulos e Inter no texto.
- Vou anexar a logo da RB e, se eu tiver, a do cliente. Não redesenhe logos.

CONTATO DA RB
${[p.contato.whatsapp && `WhatsApp: ${p.contato.whatsapp}`, p.contato.email && `E-mail: ${p.contato.email}`, p.contato.instagram && `Instagram: ${p.contato.instagram}`].filter(Boolean).join("\n")}`;
}
