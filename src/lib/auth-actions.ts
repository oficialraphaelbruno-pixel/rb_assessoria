"use server";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/db/admin";
import { linkUser } from "@/lib/auth-refresh";
import { changePassword, requestPasswordReset, resetPassword, signInEmail } from "@/lib/neon-auth";
import { ipHash } from "@/lib/security";
import { AUTH_COOKIE, AUTH_COOKIE_MAX_AGE, SESSION_COOKIE, cookieOptions, readSession, signSession } from "@/lib/session";
import { env } from "@/lib/env";

type Result = { ok: true; message?: string } | { ok: false; error: string };

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Limite de tentativas no servidor (o Neon Auth vê só o IP do servidor do site). */
async function allowed(bucket: string, limit: number, windowS: number) {
  const admin = createAdminClient();
  if (!admin) return true;
  const { data } = await admin.rpc("hit_rate_limit", { p_bucket: bucket, p_limit: limit, p_window_seconds: windowS });
  return data !== false;
}

const emailKey = (email: string) => createHash("sha256").update(`${env.ipSalt}:${email}`).digest("hex").slice(0, 32);

export async function signInAction(email: string, password: string): Promise<Result> {
  email = email.trim().toLowerCase();
  if (!EMAIL.test(email) || password.length < 8 || password.length > 200) return { ok: false, error: "E-mail ou senha inválidos." };
  const ip = await ipHash();
  if (!(await allowed(`login-ip:${ip}`, 10, 900)) || !(await allowed(`login-email:${emailKey(email)}`, 8, 3600))) {
    return { ok: false, error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." };
  }
  const r = await signInEmail(email, password).catch(() => ({ ok: false as const, status: 502 }));
  if (!r.ok) return { ok: false, error: r.status >= 500 ? "Serviço de login indisponível. Tente novamente." : "E-mail ou senha inválidos." };
  const uid = await linkUser(r.user);
  if (!uid) return { ok: false, error: "Não foi possível iniciar a sessão. Fale com o administrador." };
  const jar = await cookies();
  jar.set(AUTH_COOKIE, r.cookie, cookieOptions(AUTH_COOKIE_MAX_AGE));
  jar.set(SESSION_COOKIE, await signSession({ uid, email: r.user.email }), cookieOptions(AUTH_COOKIE_MAX_AGE));
  return { ok: true };
}

export async function requestResetAction(email: string): Promise<Result> {
  email = email.trim().toLowerCase();
  const generic = { ok: true as const, message: "Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha." };
  if (!EMAIL.test(email)) return generic;
  if (!(await allowed(`reset-ip:${await ipHash()}`, 5, 3600))) return generic;
  await requestPasswordReset(email, `${env.siteUrl.replace(/\/$/, "")}/admin/redefinir-senha`).catch(() => false);
  return generic;
}

function checkNew(p1: string, p2: string): string | null {
  if (p1.length < 10) return "Use pelo menos 10 caracteres.";
  if (p1.length > 200) return "Senha muito longa.";
  if (p1 !== p2) return "As senhas não conferem.";
  return null;
}

export async function resetWithTokenAction(token: string, p1: string, p2: string): Promise<Result> {
  const err = checkNew(p1, p2);
  if (err) return { ok: false, error: err };
  if (!/^[A-Za-z0-9._~-]{10,300}$/.test(token)) return { ok: false, error: "Link inválido. Solicite um novo." };
  if (!(await allowed(`reset-ip:${await ipHash()}`, 10, 3600))) return { ok: false, error: "Muitas tentativas. Aguarde e tente novamente." };
  const ok = await resetPassword(token, p1).catch(() => false);
  return ok ? { ok: true, message: "Senha alterada. Entre com a nova senha." } : { ok: false, error: "Link expirado ou inválido. Solicite um novo." };
}

export async function changePasswordAction(current: string, p1: string, p2: string): Promise<Result> {
  const err = checkNew(p1, p2);
  if (err) return { ok: false, error: err };
  const jar = await cookies();
  const session = await readSession(jar.get(SESSION_COOKIE)?.value);
  const auth = jar.get(AUTH_COOKIE)?.value;
  if (!session || !auth) return { ok: false, error: "Sessão expirada. Entre novamente." };
  if (!(await allowed(`chpw:${session.uid}`, 5, 3600))) return { ok: false, error: "Muitas tentativas. Aguarde e tente novamente." };
  const r = await changePassword(auth, current, p1).catch(() => ({ ok: false as const, status: 502 }));
  if (!r.ok) return { ok: false, error: "Senha atual incorreta ou serviço indisponível." };
  jar.set(AUTH_COOKIE, r.cookie, cookieOptions(AUTH_COOKIE_MAX_AGE));
  return { ok: true, message: "Senha alterada." };
}
