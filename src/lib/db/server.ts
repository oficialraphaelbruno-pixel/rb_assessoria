import "server-only";
import { cookies } from "next/headers";
import { createDbClient, dbConfigFromEnv } from "@/lib/db/client";
import { readSession, SESSION_COOKIE } from "@/lib/session";

/**
 * Cliente com a sessão do usuário (cookie assinado). Respeita RLS:
 * sem sessão válida, consulta como "anon".
 */
export async function createClient() {
  const cfg = dbConfigFromEnv();
  if (!cfg) throw new Error("Banco não configurado: defina DATA_API_URL e DATA_API_JWT_PRIVATE_KEY.");
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
  return session
    ? createDbClient(cfg, "authenticated", { sub: session.uid, fetchInit: { cache: "no-store" } })
    : createDbClient(cfg, "anon", { fetchInit: { cache: "no-store" } });
}

/** Usuário da sessão atual (id interno, o mesmo uuid do Supabase). */
export async function currentUser() {
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
  return session ? { id: session.uid, email: session.email } : null;
}
