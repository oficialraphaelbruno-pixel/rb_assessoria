import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/db/admin";
import { loadChatSettings } from "@/lib/ai/engine";

export const dynamic = "force-dynamic"; // ligar/desligar no painel vale na hora

/** Dados públicos do widget (nunca expõe regras, tom ou configuração interna). */
export async function GET() {
  const admin = createAdminClient();
  const s = admin ? await loadChatSettings(admin) : null;
  return NextResponse.json({
    enabled: !!s?.enabled,
    assistantName: s?.assistant_name ?? "Assistente RB",
    welcome: s?.welcome_message ?? "Olá! Como podemos ajudar?",
  });
}
