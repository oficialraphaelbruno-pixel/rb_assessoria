/**
 * Tokens (JWT ES256) que o servidor do site assina para a Data API do Neon.
 * A Data API valida a assinatura pela chave pública (JWKS) e troca para o
 * papel do claim "role" (anon | authenticated | service_role); o claim "sub"
 * é o id do usuário usado pelas políticas RLS (rb_auth.uid()).
 *
 * A chave privada fica só nos segredos do servidor (Cloudflare) e nunca vai
 * ao navegador. Compatível com Workers, Edge e Node (WebCrypto).
 */

export type DbRole = "anon" | "authenticated" | "service_role";

interface PrivateJwk extends JsonWebKey { kid?: string }

const TOKEN_TTL_S = 300;
const enc = new TextEncoder();

function b64url(bytes: Uint8Array | string): string {
  const b = typeof bytes === "string" ? enc.encode(bytes) : bytes;
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

let keyCache: { raw: string; jwk: PrivateJwk; key: CryptoKey } | null = null;

function parseJwk(raw: string): PrivateJwk {
  let jwk: PrivateJwk;
  try {
    jwk = JSON.parse(raw);
  } catch {
    throw new Error("DATA_API_JWT_PRIVATE_KEY inválida (esperado JWK em JSON).");
  }
  if (jwk.kty !== "EC" || jwk.crv !== "P-256" || !jwk.d) throw new Error("DATA_API_JWT_PRIVATE_KEY deve ser uma chave EC P-256 privada.");
  return jwk;
}

async function signingKey(raw: string) {
  if (keyCache?.raw === raw) return keyCache;
  const jwk = parseJwk(raw);
  const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  keyCache = { raw, jwk, key };
  return keyCache;
}

/** JWKS público (sem o campo "d") derivado da chave privada. */
export function publicJwks(raw: string) {
  const jwk = parseJwk(raw);
  return { keys: [{ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, kid: jwk.kid, alg: "ES256", use: "sig" }] };
}

const tokenCache = new Map<string, { token: string; exp: number }>();

export async function signDbToken(opts: { privateKey: string; audience: string; role: DbRole; sub?: string }): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const cacheKey = `${opts.role}:${opts.sub ?? ""}:${opts.audience}`;
  const hit = tokenCache.get(cacheKey);
  if (hit && hit.exp - now > 60) return hit.token;

  const { jwk, key } = await signingKey(opts.privateKey);
  const header = { alg: "ES256", typ: "JWT", ...(jwk.kid ? { kid: jwk.kid } : {}) };
  const payload: Record<string, unknown> = {
    iss: "rb-assessoria-site",
    aud: opts.audience,
    role: opts.role,
    iat: now,
    exp: now + TOKEN_TTL_S,
  };
  if (opts.sub) payload.sub = opts.sub;
  const data = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  // WebCrypto já devolve a assinatura ECDSA no formato JOSE (r||s, 64 bytes).
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(data)));
  const token = `${data}.${b64url(sig)}`;
  if (tokenCache.size > 200) tokenCache.clear();
  tokenCache.set(cacheKey, { token, exp: now + TOKEN_TTL_S });
  return token;
}
