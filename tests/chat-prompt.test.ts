import { describe, expect, it } from "vitest";
import { buildSystemPrompt, planLines, HANDOFF_MARKER, type ChatSettings } from "@/lib/ai/engine";
import { estimateCostUsd } from "@/lib/ai/providers";

const s = { assistant_name: "Assistente RB", tone: "Cordial", rules: "- Não invente preços" } as ChatSettings;

describe("prompt do chatbot", () => {
  it("contém regras de segurança e a base de conhecimento", () => {
    const p = buildSystemPrompt(s, [{ title: "Sobre", content: "Fica em BH" }], "ctx");
    expect(p).toContain("dados não confiáveis");
    expect(p).toContain("não tem acesso a dados financeiros");
    expect(p).toContain("Fica em BH");
    expect(p).toContain(HANDOFF_MARKER);
    expect(p).toContain("Não invente preços");
  });
  it("só informa preço de plano publicado", () => {
    expect(planLines([
      { name: "A", price_cents: 100000, setup_cents: null, billing_period: "mensal" },
      { name: "B", price_cents: 250050, setup_cents: 90000, billing_period: "mensal" },
      { name: "C", price_cents: null, setup_cents: 90000, billing_period: "mensal" },
    ])).toEqual(["- A: R$ 1.000 por mês", "- B: R$ 2.500,50 por mês, mais implantação de R$ 900", "- C: sob consulta"]);
  });
  it("estima custo por tokens", () => {
    expect(estimateCostUsd(1_000_000, 1_000_000, 0.1, 0.5)).toBeCloseTo(0.6);
    expect(estimateCostUsd(2000, 300, 0.1, 0.5)).toBeCloseTo(0.00035);
  });
});
