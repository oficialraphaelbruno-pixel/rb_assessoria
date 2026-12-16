import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient, currentUser } from "@/lib/db/server";

export interface Staff { id: string; email: string; role: "admin" | "editor"; full_name: string | null }

/** Usuário autenticado com papel de equipe (admin/editor), validado no servidor (sessão assinada + RLS). */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const user = await currentUser();
  if (!user) return null;
  const supabase = await createClient();
  // O banco gratuito "dorme" após 5 min sem uso: na primeira consulta ao acordar
  // pode haver erro temporário. Tenta de novo antes de concluir que não há acesso.
  let profile: { role: string; full_name: string | null } | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).maybeSingle();
    if (!error) { profile = data; break; }
    await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
  }
  if (!profile || (profile.role !== "admin" && profile.role !== "editor")) return null;
  return { id: user.id, email: user.email ?? "", role: profile.role as Staff["role"], full_name: profile.full_name };
});

export async function requireStaff() {
  const s = await getStaff();
  if (!s) redirect("/admin/login");
  return s;
}

export async function requireAdmin() {
  const s = await requireStaff();
  if (s.role !== "admin") redirect("/admin?erro=permissao");
  return s;
}
