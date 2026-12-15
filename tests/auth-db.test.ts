import { beforeAll, describe, expect, it } from "vitest";
import { publicJwks, signDbToken } from "@/lib/db/jwt";
import { readSession, signSession } from "@/lib/session";
import { cookiePairs } from "@/lib/neon-auth";

let privateKey = "";

beforeAll(async () => {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  privateKey = JSON.stringify({ ...(await crypto.subtle.exportKey("jwk", kp.privateKey)), kid: "t1" });
  process.env.SESSION_SECRET = "x".repeat(40);
});

const decode = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString());

describe("tokens da Data API (ES256)", () => {
  it("assina com papel, sub, audiência e validade curta; verifica com a chave pública", async () => {
    const t = await signDbToken({ privateKey, audience: "rb-assessoria", role: "authenticated", sub: "5213f720-0000-4000-8000-000000000000" });
    const [h, p, s] = t.split(".");
    expect(decode(h)).toMatchObject({ alg: "ES256", kid: "t1" });
    const payload = decode(p);
    expect(payload).toMatchObject({ role: "authenticated", aud: "rb-assessoria", sub: "5213f720-0000-4000-8000-000000000000" });
    expect(payload.exp - payload.iat).toBe(300);
    const jwks = publicJwks(privateKey);
    expect(JSON.stringify(jwks)).not.toContain('"d"');
    const pub = await crypto.subtle.importKey("jwk", jwks.keys[0], { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pub, Buffer.from(s, "base64url"), new TextEncoder().encode(`${h}.${p}`));
    expect(ok).toBe(true);
  });
  it("anon não leva sub", async () => {
    const t = await signDbToken({ privateKey, audience: "rb-assessoria", role: "anon" });
    expect(decode(t.split(".")[1]).sub).toBeUndefined();
  });
  it("recusa chave que não é EC P-256 privada", async () => {
    await expect(signDbToken({ privateKey: "{}", audience: "a", role: "anon" })).rejects.toThrow();
  });
});

describe("sessão do painel (cookie assinado)", () => {
  it("lê sessão válida e recusa alterada ou expirada", async () => {
    const v = await signSession({ uid: "5213f720-0000-4000-8000-000000000000", email: "a@b.com" });
    expect((await readSession(v))?.uid).toBe("5213f720-0000-4000-8000-000000000000");
    const [p, s] = v.split(".");
    const forged = Buffer.from(JSON.stringify({ uid: "00000000-0000-4000-8000-000000000000", email: "x", exp: 9e9 })).toString("base64url");
    expect(await readSession(`${forged}.${s}`)).toBeNull();
    expect(await readSession(`${p}.${s.slice(0, -2)}AA`)).toBeNull();
    expect(await readSession(v, Date.now() + 301_000)).toBeNull();
    expect(await readSession(undefined)).toBeNull();
  });
});

describe("cookies do Neon Auth", () => {
  it("guarda só o token de sessão e ignora cookies apagados", () => {
    const h = new Headers();
    h.append("set-cookie", "__Secure-neon-auth.session_token=abc.def; Path=/; HttpOnly; Secure; SameSite=Lax");
    h.append("set-cookie", "__Secure-neon-auth.session_data=xyz; Path=/");
    h.append("set-cookie", "old.session_token=; Max-Age=0; Path=/");
    expect(cookiePairs(new Response(null, { headers: h }))).toBe("__Secure-neon-auth.session_token=abc.def");
  });
});
