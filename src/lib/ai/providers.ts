import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { env } from "@/lib/env";

export interface ChatTurn { role: "user" | "assistant"; content: string }
export interface GenerateInput { model: string; system: string; messages: ChatTurn[]; maxOutputTokens: number; timeoutMs?: number }
export interface GenerateOutput { text: string; tokensIn: number; tokensOut: number; refused?: boolean }

export interface ChatProvider {
  id: "anthropic" | "openai" | "cloudflare";
  available(): boolean;
  generate(input: GenerateInput): Promise<GenerateOutput>;
}

const TIMEOUT_MS = 25_000;

/**
 * Chamadas HTTP diretas às APIs (sem os SDKs oficiais, que somavam ~1,5 MB ao
 * Worker da Cloudflare). Mesmo comportamento: timeout de 25 s e 1 nova tentativa
 * em erro temporário (429/5xx).
 */
async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<Record<string, unknown>> {
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (res.ok) return (await res.json()) as Record<string, unknown>;
    lastError = `${res.status} ${(await res.text()).slice(0, 300)}`;
    if (res.status !== 429 && res.status < 500) break;
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error(`Falha na API de IA: ${lastError}`);
}

interface AnthropicResponse {
  stop_reason?: string;
  content?: { type: string; text?: string }[];
  usage?: { input_tokens?: number; output_tokens?: number };
}

const anthropicProvider: ChatProvider = {
  id: "anthropic",
  available: () => !!env.anthropicKey,
  async generate({ model, system, messages, maxOutputTokens }) {
    const res = (await postJson(
      "https://api.anthropic.com/v1/messages",
      { "x-api-key": env.anthropicKey ?? "", "anthropic-version": "2023-06-01" },
      {
        model,
        // margem para o raciocínio interno do modelo além do texto visível
        max_tokens: maxOutputTokens + 1024,
        system,
        messages,
        output_config: { effort: "low" },
      },
    )) as AnthropicResponse;
    const tokensIn = res.usage?.input_tokens ?? 0;
    const tokensOut = res.usage?.output_tokens ?? 0;
    if (res.stop_reason === "refusal") return { text: "", tokensIn, tokensOut, refused: true };
    const text = (res.content ?? []).flatMap((b) => (b.type === "text" && b.text ? [b.text] : [])).join("\n").trim();
    return { text, tokensIn, tokensOut };
  },
};

interface OpenAIResponse {
  choices?: { message?: { content?: string | null; refusal?: string | null } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

const openaiProvider: ChatProvider = {
  id: "openai",
  available: () => !!env.openaiKey,
  async generate({ model, system, messages, maxOutputTokens }) {
    const res = (await postJson(
      "https://api.openai.com/v1/chat/completions",
      { authorization: `Bearer ${env.openaiKey ?? ""}` },
      {
        model,
        max_completion_tokens: maxOutputTokens + 1024,
        // modelos com raciocínio: esforço baixo deixa a resposta rápida e barata
        ...(/^gpt-[5-9]/.test(model) ? { reasoning_effort: "low" } : {}),
        messages: [{ role: "system", content: system }, ...messages],
      },
    )) as OpenAIResponse;
    const choice = res.choices?.[0];
    return {
      text: (choice?.message?.content ?? "").trim(),
      tokensIn: res.usage?.prompt_tokens ?? 0,
      tokensOut: res.usage?.completion_tokens ?? 0,
      refused: !!choice?.message?.refusal,
    };
  },
};

interface WorkersAI { run(model: string, input: unknown): Promise<unknown> }
interface WorkersAIResponse extends OpenAIResponse { response?: string | null }

/** Binding "AI" do Worker (wrangler.jsonc). Fora da Cloudflare não existe e o provedor fica indisponível. */
function workersAI(): WorkersAI | null {
  try {
    return (getCloudflareContext().env as unknown as { AI?: WorkersAI }).AI ?? null;
  } catch {
    return null;
  }
}

/** Usado se o modelo escolhido falhar ou devolver resposta vazia. */
const CF_RESERVA = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

/**
 * Workers AI: roda na própria conta Cloudflare, sem chave. No plano Free há uma cota diária
 * (10.000 neurons); acima dela a Cloudflare recusa a chamada, sem cobrar, e o site usa a resposta fixa.
 */
const cloudflareProvider: ChatProvider = {
  id: "cloudflare",
  available: () => !!workersAI(),
  async generate({ model, system, messages, maxOutputTokens, timeoutMs = 20_000 }) {
    const ai = workersAI();
    if (!ai) throw new Error("Workers AI indisponível");
    let erro = "resposta vazia";
    let tokensIn = 0, tokensOut = 0;
    for (const m of [...new Set([model, CF_RESERVA])]) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const res = (await Promise.race([
          ai.run(m, {
            messages: [{ role: "system", content: system }, ...messages],
            max_tokens: maxOutputTokens + (m.includes("gpt-oss") ? 1024 : 0),
            ...(m.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
          }),
          new Promise((_, no) => { timer = setTimeout(() => no(new Error("tempo esgotado")), timeoutMs); }),
        ])) as WorkersAIResponse;
        tokensIn += res.usage?.prompt_tokens ?? 0;
        tokensOut += res.usage?.completion_tokens ?? 0;
        const raw = res.choices?.[0]?.message?.content ?? res.response;
        const text = (typeof raw === "string" ? raw : raw ? JSON.stringify(raw) : "").trim();
        if (text) return { text, tokensIn, tokensOut };
      } catch (e) {
        erro = (e as Error).message;
        if (/3036|daily free allocation/i.test(erro)) break; // cota do dia acabou: o reserva também falharia
      } finally {
        clearTimeout(timer);
      }
    }
    throw new Error(`Workers AI: ${erro.slice(0, 200)}`);
  },
};

export const PROVIDERS = { anthropic: anthropicProvider, openai: openaiProvider, cloudflare: cloudflareProvider } as const;
export type ProviderId = keyof typeof PROVIDERS;

export const MODEL_SUGGESTIONS: Record<ProviderId, { id: string; label: string; input: number; output: number }[]> = {
  cloudflare: [
    { id: "@cf/openai/gpt-oss-120b", label: "GPT-OSS 120B (recomendado, cota gratuita)", input: 0, output: 0 },
    { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", label: "Llama 3.3 70B (cota gratuita)", input: 0, output: 0 },
  ],
  anthropic: [
    { id: "claude-haiku-5-5", label: "Claude Haiku 5.5 (recomendado: mais barato)", input: 0.1, output: 0.5 },
    { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5 (mais capaz)", input: 2, output: 10 },
  ],
  openai: [
    { id: "gpt-6-luna", label: "GPT-6 Luna (recomendado: mais barato)", input: 0.1, output: 0.5 },
  ],
};

export function estimateCostUsd(tokensIn: number, tokensOut: number, pricePerMIn: number, pricePerMOut: number) {
  return (tokensIn / 1_000_000) * pricePerMIn + (tokensOut / 1_000_000) * pricePerMOut;
}
