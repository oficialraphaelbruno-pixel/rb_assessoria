import { describe, expect, it } from "vitest";
import { followupMessage, isLikelyMobile, outreachKind, outreachMessage, outreachWhatsappLink } from "@/lib/outreach";

const base = { name: "X", company: null, city: "Santa Luzia", segment: null, audience: null, phone: "(31) 98902-4443" };

describe("abordagem por segmento", () => {
  it("classifica segmentos da prospecção", () => {
    expect(outreachKind({ ...base, segment: "Barbearia" })).toBe("barbearia");
    expect(outreachKind({ ...base, segment: "Salão de beleza" })).toBe("beleza");
    expect(outreachKind({ ...base, segment: "Unhas / manicure" })).toBe("olhar_unhas");
    expect(outreachKind({ ...base, segment: "Lash designer" })).toBe("olhar_unhas");
    expect(outreachKind({ ...base, segment: "Clínica de estética" })).toBe("estetica");
    expect(outreachKind({ ...base, segment: "Escolinha de futebol" })).toBe("escolinha");
    expect(outreachKind({ ...base, segment: "Clube amador" })).toBe("clube");
    expect(outreachKind({ ...base, segment: "Liga" })).toBe("clube");
    expect(outreachKind({ ...base, segment: "Padaria" })).toBe("geral");
  });
  it("personaliza com nome e cidade, sem prometer resultado", () => {
    const m = outreachMessage({ ...base, company: "Barbearia Alfa", segment: "Barbearia" }, "Raphael");
    expect(m).toContain("Barbearia Alfa");
    expect(m).toContain("Raphael");
    expect(m).not.toMatch(/garant|dobrar|triplicar|100%/i);
  });
  it("pergunta antes de oferecer, em todos os segmentos, e muda a cada retorno", () => {
    for (const segment of ["Barbearia", "Lash designer", "Estética", "Salão de beleza", "Escolinha de futebol", "Clube amador", "Pizzaria", "Padaria"]) {
      const l = { ...base, company: "Empresa Alfa - Santa Luzia", segment };
      const m = outreachMessage(l);
      expect(m).toMatch(/antes de oferecer/);
      expect(m).toMatch(/credibilidade|confiança|segurança/);
      expect(m).toMatch(/\?$/);
      expect(m).toContain("Empresa Alfa,");
      expect(m).not.toMatch(/R\$|garant|100%/i);
      expect(followupMessage(l, "Raphael", 1)).toContain("?");
      expect(followupMessage(l, "Raphael", 2)).toContain("última mensagem");
    }
  });
  it("gera link do WhatsApp com DDI e só para números válidos", () => {
    expect(outreachWhatsappLink(base, "Oi")).toBe("https://wa.me/5531989024443?text=Oi");
    expect(outreachWhatsappLink({ ...base, phone: "123" }, "Oi")).toBeNull();
    expect(isLikelyMobile("(31) 98902-4443")).toBe(true);
    expect(isLikelyMobile("(31) 3462-1923")).toBe(false);
  });
});
