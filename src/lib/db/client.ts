import { PostgrestClient } from "@supabase/postgrest-js";
import { signDbToken, type DbRole } from "@/lib/db/jwt";

/**
 * Cliente da Data API do Neon (compatível com PostgREST / supabase-js):
 * as consultas .from().select()/.insert()/.rpc() do projeto continuam iguais.
 * Sem importações de Node — funciona no Worker, no middleware e nos testes.
 */
export interface DbConfig {
  url: string;
  privateKey: string;
  audience: string;
}

export function dbConfigFromEnv(): DbConfig | null {
  // Tolera espaços e aspas colados por engano nos painéis de segredos.
  const clean = (v?: string) => (v || "").trim().replace(/^['"]|['"]$/g, "").trim();
  const url = clean(process.env.DATA_API_URL);
  const privateKey = clean(process.env.DATA_API_JWT_PRIVATE_KEY);
  if (!url || !privateKey) return null;
  if (!/^https:\/\/[^\s]+$/.test(url)) {
    console.error("[db] DATA_API_URL inválida: deve começar com https:// e não ter espaços.");
    return null;
  }
  return { url: url.replace(/\/$/, ""), privateKey, audience: clean(process.env.DATA_API_JWT_AUDIENCE) || "rb-assessoria" };
}

type FetchInit = RequestInit & { next?: { tags?: string[]; revalidate?: number | false } };

export function createDbClient(cfg: DbConfig, role: DbRole, opts: { sub?: string; fetchInit?: FetchInit } = {}) {
  const authFetch: typeof fetch = async (input, init) => {
    const token = await signDbToken({ privateKey: cfg.privateKey, audience: cfg.audience, role, sub: opts.sub });
    const headers = new Headers(init?.headers);
    headers.set("authorization", `Bearer ${token}`);
    return fetch(input, { ...init, ...opts.fetchInit, headers } as RequestInit);
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new PostgrestClient<any>(cfg.url, { fetch: authFetch });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = PostgrestClient<any>;

/**
 * Cliente "desligado" para quando o banco não está configurado (CI ou build
 * sem segredos): toda consulta devolve erro e as páginas públicas usam os
 * textos padrão, em vez de derrubar o build.
 */
export function createUnconfiguredClient(fetchInit?: FetchInit) {
  // Faz uma chamada real (que falha na hora) com as mesmas opções de cache:
  // assim o Next mantém a página como ISR com a tag "content" e ela é
  // regenerada com o conteúdo do banco quando o site for revalidado.
  const offline: typeof fetch = async (_input, init) => {
    try { await fetch("http://127.0.0.1:9/banco-nao-configurado", { ...init, ...fetchInit, signal: AbortSignal.timeout(500) } as RequestInit); } catch { /* esperado */ }
    return new Response(JSON.stringify({ message: "Banco não configurado" }), { status: 503, headers: { "content-type": "application/json" } });
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new PostgrestClient<any>("http://banco-nao-configurado.invalid", { fetch: offline });
}
