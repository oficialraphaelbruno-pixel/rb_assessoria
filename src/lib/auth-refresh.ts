import { createDbClient, dbConfigFromEnv } from "@/lib/db/client";
import { getAuthSession, type AuthUser } from "@/lib/neon-auth";
import { signSession } from "@/lib/session";

/** Liga o usuário do Neon Auth ao id interno (mesmo uuid do Supabase). */
export async function linkUser(user: AuthUser): Promise<string | null> {
  const cfg = dbConfigFromEnv();
  if (!cfg) return null;
  const db = createDbClient(cfg, "service_role", { fetchInit: { cache: "no-store" } });
  const { data, error } = await db.rpc("auth_link_user", { p_neon_id: user.id, p_email: user.email, p_email_verified: user.emailVerified });
  if (error || typeof data !== "string") return null;
  return data;
}

/** Renova a sessão curta a partir do cookie do Neon Auth. Sem Node: roda no middleware. */
export async function refreshSession(authCookie: string): Promise<{ session: string; authCookie: string } | null> {
  const r = await getAuthSession(authCookie).catch(() => null);
  if (!r) return null;
  const uid = await linkUser(r.user);
  if (!uid) return null;
  return { session: await signSession({ uid, email: r.user.email }), authCookie: r.cookie };
}
