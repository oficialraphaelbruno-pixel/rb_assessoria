/**
 * Sessão do painel em cookie assinado (HMAC-SHA256), validada sem ir ao banco.
 * - rb_sess: { uid, email, exp } com validade curta (5 min), renovada pelo
 *   middleware consultando o Neon Auth — logout/remoção de acesso vale em até 5 min;
 * - rb_auth: cookie de sessão do Neon Auth (httpOnly), usado só para renovar.
 * Sem APIs de Node: roda no middleware e no Worker.
 */

export const SESSION_COOKIE = "rb_sess";
export const AUTH_COOKIE = "rb_auth";
export const SESSION_TTL_S = 300;
export const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export interface Session { uid: string; email: string; exp: number }

const enc = new TextEncoder();
let keyCache: { secret: string; key: CryptoKey } | null = null;

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

function sessionSecret(): string | null {
  const s = process.env.SESSION_SECRET || "";
  return s.length >= 32 ? s : null;
}

async function hmacKey(secret: string) {
  if (keyCache?.secret === secret) return keyCache.key;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  keyCache = { secret, key };
  return key;
}

export async function signSession(data: { uid: string; email: string }, now = Date.now()): Promise<string> {
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET ausente ou curto (mínimo 32 caracteres).");
  const payload = b64url(enc.encode(JSON.stringify({ uid: data.uid, email: data.email, exp: Math.floor(now / 1000) + SESSION_TTL_S })));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(payload)));
  return `${payload}.${b64url(sig)}`;
}

/** Devolve a sessão se a assinatura for válida e não estiver expirada. */
export async function readSession(value: string | undefined, now = Date.now()): Promise<Session | null> {
  const secret = sessionSecret();
  if (!value || !secret) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), fromB64url(sig), enc.encode(payload));
    if (!ok) return null;
    const s = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as Session;
    if (typeof s.uid !== "string" || !/^[0-9a-f-]{36}$/i.test(s.uid) || typeof s.exp !== "number") return null;
    return s.exp > Math.floor(now / 1000) ? s : null;
  } catch {
    return null;
  }
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});
