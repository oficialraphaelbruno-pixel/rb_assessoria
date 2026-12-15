/**
 * Cliente mínimo do Neon Auth (Better Auth gerenciado) via HTTP.
 * O SDK oficial (@neon/auth) exige Next.js 16; este projeto usa Next.js 15,
 * então chamamos os mesmos endpoints REST diretamente, do servidor.
 * O cookie de sessão do Neon Auth fica guardado no cookie httpOnly "rb_auth".
 * Sem APIs de Node: roda no middleware e no Worker.
 */

export interface AuthUser { id: string; email: string; emailVerified: boolean; name?: string }

function base(): string {
  const url = process.env.NEON_AUTH_URL || "";
  if (!url) throw new Error("NEON_AUTH_URL não configurada.");
  return url.replace(/\/$/, "");
}

function origin(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").origin;
  } catch {
    return "http://localhost:3000";
  }
}

const TIMEOUT_MS = 10_000;

async function call(path: string, init: { method?: string; body?: unknown; cookie?: string }) {
  const headers: Record<string, string> = { origin: origin(), accept: "application/json" };
  if (init.body !== undefined) headers["content-type"] = "application/json";
  if (init.cookie) headers.cookie = init.cookie;
  return fetch(`${base()}${path}`, {
    method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

/** Extrai "nome=valor" dos Set-Cookie da resposta (ignora cookies apagados). */
export function cookiePairs(res: Response): string {
  const list = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  const pairs: string[] = [];
  for (const raw of list) {
    const first = raw.split(";")[0] ?? "";
    const eq = first.indexOf("=");
    if (eq <= 0) continue;
    const name = first.slice(0, eq).trim();
    const value = first.slice(eq + 1).trim();
    if (!value || /max-age=0/i.test(raw) || /expires=thu, 01 jan 1970/i.test(raw)) continue;
    if (!/session_token/i.test(name)) continue; // só o token de sessão é necessário
    pairs.push(`${name}=${value}`);
  }
  return pairs.join("; ");
}

function toUser(u: unknown): AuthUser | null {
  const o = u as { id?: unknown; email?: unknown; emailVerified?: unknown; name?: unknown } | null;
  if (!o || typeof o.id !== "string" || typeof o.email !== "string") return null;
  return { id: o.id, email: o.email.toLowerCase(), emailVerified: o.emailVerified === true, name: typeof o.name === "string" ? o.name : undefined };
}

export async function signInEmail(email: string, password: string): Promise<{ ok: true; user: AuthUser; cookie: string } | { ok: false; status: number }> {
  const res = await call("/sign-in/email", { body: { email, password, rememberMe: true } });
  if (!res.ok) return { ok: false, status: res.status };
  const json = (await res.json().catch(() => null)) as { user?: unknown } | null;
  const user = toUser(json?.user);
  const cookie = cookiePairs(res);
  if (!user || !cookie) return { ok: false, status: 502 };
  return { ok: true, user, cookie };
}

/** Valida a sessão no Neon Auth. Devolve o usuário e, se renovado, o novo cookie. */
export async function getAuthSession(cookie: string): Promise<{ user: AuthUser; cookie: string } | null> {
  const res = await call("/get-session", { cookie });
  if (!res.ok) return null;
  const json = (await res.json().catch(() => null)) as { user?: unknown } | null;
  const user = toUser(json?.user);
  if (!user) return null;
  return { user, cookie: cookiePairs(res) || cookie };
}

export async function signOutAuth(cookie: string) {
  await call("/sign-out", { body: {}, cookie }).catch(() => null);
}

export async function requestPasswordReset(email: string, redirectTo: string) {
  const res = await call("/request-password-reset", { body: { email, redirectTo } });
  return res.ok;
}

export async function resetPassword(token: string, newPassword: string) {
  const res = await call("/reset-password", { body: { token, newPassword } });
  return res.ok;
}

export async function changePassword(cookie: string, currentPassword: string, newPassword: string) {
  const res = await call("/change-password", { body: { currentPassword, newPassword, revokeOtherSessions: true }, cookie });
  return res.ok ? { ok: true as const, cookie: cookiePairs(res) || cookie } : { ok: false as const, status: res.status };
}
