"use client";
import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { changePasswordAction, resetWithTokenAction } from "@/lib/auth-actions";

/**
 * Com ?token= (link do e-mail do Neon Auth): define nova senha.
 * Sem token (usuário logado): troca a senha informando a atual.
 */
function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") || "";
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const p1 = String(fd.get("p1") || ""), p2 = String(fd.get("p2") || "");
    setBusy(true); setError(""); setInfo("");
    const r = token ? await resetWithTokenAction(token, p1, p2) : await changePasswordAction(String(fd.get("current") || ""), p1, p2);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setInfo(r.message ?? "Senha alterada.");
    setTimeout(() => router.replace(token ? "/admin/login" : "/admin"), 1200);
  }
  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-card">
      <h1 className="text-lg font-bold text-navy-800">Definir nova senha</h1>
      {!token && <div><label htmlFor="current" className="label">Senha atual</label><input id="current" name="current" type="password" required autoComplete="current-password" className="input" /></div>}
      <div><label htmlFor="p1" className="label">Nova senha</label><input id="p1" name="p1" type="password" required autoComplete="new-password" className="input" /></div>
      <div><label htmlFor="p2" className="label">Repita a senha</label><input id="p2" name="p2" type="password" required autoComplete="new-password" className="input" /></div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {info && <p role="status" className="text-sm text-emerald-700">{info}</p>}
      <button type="submit" disabled={busy} className="btn-dark w-full">Salvar senha</button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-mist-50 px-4">
      <Suspense fallback={null}><ResetForm /></Suspense>
    </main>
  );
}
