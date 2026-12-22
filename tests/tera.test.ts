import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { aplicarAjustes, grupoPendente, mensagemPedido, precoUnitario, selecaoVazia, situacao, TERA_BAIRROS, TERA_MENU, textoOpcoes, total, type Pedido } from "@/lib/tera/data";
import { isLikelyMobile, outreachKind, outreachMessage, outreachWhatsappLink } from "@/lib/outreach";
import { lerTabela, ofertaTera, textoTabela, type Tabela } from "@/lib/tera/proposta";

const itens = TERA_MENU.flatMap((c) => c.items);
describe("Tera Sushi", () => {
  it("cardápio íntegro: ids únicos, preços e fotos existentes", () => {
    expect(itens).toHaveLength(126);
    expect(new Set(itens.map((i) => i.id)).size).toBe(126);
    for (const i of itens) {
      expect(i.p).toBeGreaterThan(0);
      if (i.promo) expect(i.promo).toBeLessThan(i.p);
      if (i.img) expect(existsSync(`public/clientes/tera/pratos/${i.img}.webp`)).toBe(true);
    }
    expect(new Set(TERA_BAIRROS.map((b) => b[0])).size).toBe(TERA_BAIRROS.length);
  });
  it("exige as escolhas obrigatórias e soma adicionais", () => {
    const i = itens.find((x) => x.n.startsWith("Tera Basic (25"))!;
    const s = selecaoVazia(i);
    expect(grupoPendente(i, s)).toBe("Molhos");
    s[1][0] = 1; s[2][0] = 1; s[3][1] = 2;
    expect(grupoPendente(i, s)).toBeNull();
    expect(precoUnitario(i, s)).toBe(4990 + 2 * i.g![3].o[1][1]);
    expect(textoOpcoes(i, s)).toHaveLength(3);
    s[1][0] = 3;
    expect(grupoPendente(i, s)).toBe("Molhos");
  });
  it("horário de Brasília", () => {
    expect(situacao(new Date("2026-12-22T21:30:00Z"))).toMatchObject({ aberto: true, texto: "Aberto até 23h" });
    expect(situacao(new Date("2026-12-22T15:00:00Z")).texto).toBe("Abre hoje às 18h");
    expect(situacao(new Date("2026-12-21T22:00:00Z")).texto).toBe("Abre amanhã às 18h");
    expect(situacao(new Date("2026-12-26T02:15:00Z")).texto).toBe("Aberto até 23h30");
  });
  it("mensagem do pedido e ajustes do painel", () => {
    const p: Pedido = { id: "101", em: "", nome: "Ana", telefone: "31", tipo: "entrega", bairro: "Palmital", endereco: "Rua A, 1", pagamento: "Pix", taxa: 600, status: "novo", itens: [{ id: "1", n: "Hot", qtd: 2, unit: 800, opcoes: [] }] };
    expect(total(p)).toBe(2200);
    expect(mensagemPedido(p)).toMatch(/2x Hot: R\$\s16,00[\s\S]*Total: R\$\s22,00/);
    const id = itens.find((i) => i.promo)!.id;
    expect(aplicarAjustes(TERA_MENU, { [id]: { preco: 100 } }).flatMap((c) => c.items).find((i) => i.id === id)).toMatchObject({ p: 100, promo: undefined });
  });
  it("abordagem usa o texto do Tera e o WhatsApp correto", () => {
    const l = { name: "Tera Sushi", company: "Tera Sushi", city: "Santa Luzia", segment: "Restaurante", audience: "empresa", phone: "(31) 8608-6702" };
    expect(outreachKind(l)).toBe("restaurante");
    expect(outreachMessage(l)).toContain("financeiro do dia");
    expect(outreachWhatsappLink(l, "x")).toContain("wa.me/553186086702");
    expect(isLikelyMobile(l.phone)).toBe(true);
    expect(isLikelyMobile("(31) 3333-4444")).toBe(false);
  });
  it("proposta: valores voltam iguais do histórico e a oferta segue a opção", () => {
    const t: Tabela = { site: { setup: 100000, minimo: 50050, mensal: 9900 }, painel: { setup: 234567, minimo: 0, mensal: 12345 }, completo: { setup: 1, minimo: 1, mensal: 100000000 } };
    expect(lerTabela(textoTabela(t, "completo"))).toEqual({ tabela: t, escolhida: "completo" });
    expect(lerTabela("outra anotação")).toBeNull();
    expect(ofertaTera("site", t.site)).not.toMatch(/painel|financeiro/i);
    expect(ofertaTera("painel", t.painel)).toContain("R$ 2.345,67");
    expect(ofertaTera("painel", t.painel)).not.toContain("Instagram");
    expect(ofertaTera("completo", { setup: 0, mensal: 0 })).toContain("[valor mensal]");
  });
});
