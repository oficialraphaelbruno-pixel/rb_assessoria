import { describe, expect, it } from "vitest";
import { calcularDesconto, extrairSemIA, lerLinkGoogle, linkGoogle, montarSugestao, promptPdf, validarContatos, type PriceItem } from "@/lib/captacao";
import { limparItens, podeResponder, totais } from "@/lib/proposals";
import { montarFila, type QueueLead } from "@/lib/queue";

const texto = `Escolinha Alfa\n4,8 (120) Escola de futebol\nContagem\n(31) 98888-7777\nRota\nEscolinha Beta\n4,5 (12) Escola de futebol\n(31) 3333-4444`;
const item = (o: Partial<PriceItem> = {}): PriceItem => ({ id: "a", kind: "projeto", name: "Site", summary: null, includes: ["Página inicial"], setup_cents: 100000, month_cents: 10000, min_setup_cents: 90000, min_month_cents: 8000, ...o });
const lead = { name: "Escolinha Alfa", company: "Escolinha Alfa", city: "Contagem", segment: "Escolinha de futebol", audience: "clube", phone: "(31) 98888-7777" };

describe("agente de captação", () => {
  it("só aceita links do Google por https", () => {
    expect(linkGoogle("veja https://maps.app.goo.gl/abc")).toBe("https://maps.app.goo.gl/abc");
    expect(linkGoogle("https://www.google.com.br/maps/search/x")).toBeTruthy();
    for (const u of ["http://google.com/x", "https://google.com.evil.com/x", "https://evilgoogle.com/x", "https://127.0.0.1/", "https://google.com@evil.com/"]) expect(linkGoogle(u)).toBeNull();
  });
  it("lê nome e busca do endereço", () => {
    expect(lerLinkGoogle("https://www.google.com/maps/place/Escolinha+Alfa/@-19,-44,17z")).toEqual({ nome: "Escolinha Alfa" });
    expect(lerLinkGoogle("https://www.google.com/search?q=escolinha+em+bh")).toEqual({ busca: "escolinha em bh" });
  });
  it("descarta o que a IA inventar", () => {
    const c = validarContatos([{ nome: "Escolinha Alfa", telefone: "(31) 98888-7777", cidade: "Betim" }, { nome: "Empresa Falsa", telefone: "(31) 90000-0000" }, { nome: "Escolinha Beta", telefone: "(31) 97777-0000" }], texto);
    expect(c.map((x) => [x.nome, x.telefone, x.cidade])).toEqual([["Escolinha Alfa", "(31) 98888-7777", null], ["Escolinha Beta", null, null]]);
  });
  it("separa contatos sem IA", () => {
    expect(extrairSemIA(texto).map((c) => [c.nome, c.telefone])).toEqual([["Escolinha Alfa", "(31) 98888-7777"], ["Escolinha Beta", "(31) 3333-4444"]]);
  });
  it("nunca passa do mínimo no desconto", () => {
    expect(calcularDesconto(item(), 30, "x", "2027-01-01")?.por).toBe(90000);
    expect(calcularDesconto(item(), 5, "x", "2027-01-01")?.por).toBe(95000);
    expect(calcularDesconto(item({ min_setup_cents: null }), 10, "x", "2027-01-01")).toBeNull();
    expect(calcularDesconto(item(), 0, "x", "2027-01-01")).toBeNull();
    expect(calcularDesconto(item({ setup_cents: 0 }), 10, "x", "2027-01-01")).toMatchObject({ sobre: "primeira_mensalidade", por: 9000 });
  });
  it("troca mensagem com preço ou promessa pelo modelo do segmento", () => {
    const ruim = montarSugestao({ item_id: "a", mensagem: "Olá! Garantimos dobrar seus alunos por R$ 100 agora mesmo, vamos conversar sobre isso hoje?" }, lead, [item()], "Raphael", "2027-01-01")!;
    expect(ruim.mensagem).not.toMatch(/garant|R\$/i);
    expect(montarSugestao({ item_id: "a", objecao: "O investimento se paga rápido.", desconto_pct: 5, desconto_motivo: "Válido até novembro" }, lead, [item()], "Raphael", "2027-01-01")).toMatchObject({ objecao: null, desconto: { motivo: "Condição para quem decidir dentro do prazo." } });
    expect(montarSugestao(null, lead, [item()], "Raphael", "2027-01-01")).toMatchObject({ comIA: false, desconto: null });
  });
  it("prompt do PDF respeita as opções e não mostra o mínimo", () => {
    const s = montarSugestao({ item_id: "a", desconto_pct: 10 }, lead, [item()], "Raphael", "2027-01-01")!;
    const base = { nome: "Escolinha Alfa", s, inclui: ["Página inicial"], contato: { whatsapp: "1", email: "e", instagram: "i" } };
    expect(promptPdf({ ...base, comValores: true, comDesconto: false })).not.toContain("Condição especial");
    expect(promptPdf({ ...base, comValores: true, comDesconto: true })).toContain("Condição especial");
    expect(promptPdf({ ...base, comValores: false, comDesconto: true })).not.toContain("R$");
  });
});

describe("propostas", () => {
  it("valida itens e soma", () => {
    const i = limparItens([{ nome: "Site", inclui: ["a", ""], setup: 100, mensal: 10 }, { nome: "Logo", setup: 50, mensal: 0 }]);
    expect(totais(i)).toEqual({ setup: 150, mensal: 10 });
    for (const x of [[], [{ nome: "", setup: 1, mensal: 0 }], [{ nome: "a", setup: -1, mensal: 0 }], [{ nome: "a", setup: 0, mensal: 0 }], [{ nome: "a", setup: 1.5, mensal: 0 }]]) expect(() => limparItens(x)).toThrow();
  });
  it("só responde se enviada e no prazo", () => {
    expect(podeResponder({ status: "vista", valid_until: "2027-01-10" }, "2027-01-10")).toBe(true);
    expect(podeResponder({ status: "vista", valid_until: "2027-01-10" }, "2027-01-11")).toBe(false);
    for (const status of ["rascunho", "aceita", "recusada", "cancelada"] as const) expect(podeResponder({ status, valid_until: "2027-01-10" }, "2027-01-01")).toBe(false);
  });
});

describe("fila do dia", () => {
  const l = (id: string, o: Partial<QueueLead> = {}): QueueLead => ({ ...lead, id, stage: "novo", priority: "media", next_followup_at: null, created_at: "2026-12-01", ...o });
  it("põe retornos antes e completa a meta com os de maior prioridade", () => {
    const f = montarFila([l("m"), l("a", { priority: "alta" }), l("r", { stage: "contato", next_followup_at: "2026-12-10" }), l("fixo", { phone: "(31) 3333-4444" }), l("sem", { no_whatsapp: true }), l("fut", { next_followup_at: "2027-02-01" }), l("x", { stage: "perdido", next_followup_at: "2026-12-10" })], "2026-12-22", 0, 2);
    expect(f.retornos.map((x) => x.id)).toEqual(["r"]);
    expect(f.novos.map((x) => x.id)).toEqual(["a"]);
    expect(f.restantes).toBe(2);
  });
});
