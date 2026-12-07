import { describe, expect, it } from "vitest";
import { isLikelyMobile, outreachKind, outreachMessage, outreachWhatsappLink } from "@/lib/outreach";

const base = { name: "X", company: null, city: "Santa Luzia", segment: null, audience: null, phone: "(31) 98902-4443" };

describe("abordagem por segmento", () => {
  it("classifica segmentos da prospecção", () => {
    expect(outreachKind({ ...base, segment: "Barbearia" })).toBe("barbearia");
    expect(outreachKind({ ...base, segment: "Salão de beleza" })).toBe("beleza");
    expect(outreachKind({ ...base, segment: "Unhas / manicure" })).toBe("beleza");
    expect(outreachKind({ ...base, segment: "Escolinha de futebol" })).toBe("escolinha");
    expect(outreachKind({ ...base, segment: "Clube amador" })).toBe("clube");
    expect(outreachKind({ ...base, segment: "Liga" })).toBe("clube");
    expect(outreachKind({ ...base, segment: "Padaria" })).toBe("geral");
  });
  it("personaliza com nome e cidade, sem prometer resultado", () => {
    const m = outreachMessage({ ...base, company: "Barbearia Alfa", segment: "Barbearia" }, "Raphael");
    expect(m).toContain("Barbearia Alfa");
    expect(m).toContain("Santa Luzia");
    expect(m).toContain("Raphael");
    expect(m).not.toMatch(/garant|dobrar|triplicar|100%/i);
  });
  it("gera link do WhatsApp com DDI e só para números válidos", () => {
    expect(outreachWhatsappLink(base, "Oi")).toBe("https://wa.me/5531989024443?text=Oi");
    expect(outreachWhatsappLink({ ...base, phone: "123" }, "Oi")).toBeNull();
    expect(isLikelyMobile("(31) 98902-4443")).toBe(true);
    expect(isLikelyMobile("(31) 3462-1923")).toBe(false);
  });
});
