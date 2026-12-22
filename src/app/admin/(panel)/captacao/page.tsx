import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { PageHeader } from "@/components/admin/page-header";
import { AgentWorkspace, type AgentItem, type AgentLead } from "@/components/admin/agent-workspace";
import { PROVIDERS } from "@/lib/ai/providers";
import { getSettings } from "@/lib/content";
import { UUID } from "@/lib/admin/parse";

export default async function AgentPage({ searchParams }: { searchParams: Promise<{ lead?: string }> }) {
  await requireAdmin();
  const { lead } = await searchParams;
  const db = await createClient();
  const cols = "id, name, company, city, segment, audience, phone, instagram_url, agent_suggestion";
  const [{ data: inicial }, { data: recentes }, { data: itens }, s] = await Promise.all([
    lead && UUID.test(lead) ? db.from("leads").select(cols).eq("id", lead).maybeSingle() : Promise.resolve({ data: null }),
    db.from("leads").select(cols).not("agent_suggestion", "is", null).order("updated_at", { ascending: false }).limit(8),
    db.from("price_items").select("id, name, includes").eq("active", true).order("sort_order"),
    getSettings(),
  ]);
  return (
    <>
      <PageHeader title="Agente de captação" description="Cole o que você achou no Google. O agente separa os contatos, sugere o serviço e a mensagem, diz se cabe desconto e escreve o prompt do PDF."
        actions={<Link href="/admin/precos" className="btn-ghost px-4 py-2.5 text-xs">Tabela de preços</Link>} />
      {!PROVIDERS.cloudflare.available() && <p role="status" className="mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">A IA não está ligada neste servidor. O agente usa a leitura simples e os modelos de mensagem por segmento.</p>}
      <AgentWorkspace inicial={(inicial as unknown as AgentLead) ?? null} recentes={(recentes ?? []) as unknown as AgentLead[]} itens={(itens ?? []) as AgentItem[]}
        contato={{ whatsapp: s.contact.whatsapp_display ?? "", email: s.contact.email ?? "", instagram: s.contact.instagram_url ?? "" }} />
    </>
  );
}
