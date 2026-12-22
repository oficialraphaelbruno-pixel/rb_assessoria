import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProposalAnswer } from "@/components/proposal-answer";
import { ProposalView } from "@/components/proposal-view";
import { createAdminClient } from "@/lib/db/admin";
import { getSettings } from "@/lib/content";
import { dataBR, podeResponder, vencida, type Proposal } from "@/lib/proposals";
import { whatsappLink } from "@/lib/utils";

export const dynamic = "force-dynamic";
// Título genérico de propósito: quem receber o link encaminhado não vê o nome do cliente na prévia.
export const metadata: Metadata = { title: "Proposta comercial", description: "Proposta da RB Assessoria & Comunicação.", robots: { index: false, follow: false }, referrer: "no-referrer", alternates: { canonical: null } };

export default async function ProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = /^[0-9a-f]{48}$/.test(token) ? createAdminClient() : null;
  if (!db) notFound();
  const [{ data }, s] = await Promise.all([
    db.from("proposals").select("id, number, token, lead_id, client_name, title, intro, items, setup_cents, month_cents, min_months, conditions, valid_until, version, status, accepted_at, accepted_name, declined_at").eq("token", token).in("status", ["enviada", "vista", "aceita", "recusada"]).maybeSingle(),
    getSettings(),
  ]);
  if (!data) notFound();
  const p = data as unknown as Proposal;
  const aviso = p.status === "aceita" ? `Aceita por ${p.accepted_name} em ${new Date(p.accepted_at!).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}.`
    : p.status === "recusada" ? "Esta proposta foi recusada. Se quiser retomar, fale com a RB."
    : vencida(p) ? `A validade terminou em ${dataBR(p.valid_until)}. Peça uma versão atualizada pelo WhatsApp.` : null;
  return (
    <main className="min-h-screen bg-[#eaf0f2] px-3 py-4 sm:px-6 sm:py-10 print:bg-[#fff] print:p-0">
      <div className="mx-auto max-w-4xl">
        <ProposalView p={p}>
          <ProposalAnswer token={token} version={p.version} aberta={podeResponder(p)} aviso={aviso} whatsapp={whatsappLink(s.contact.whatsapp_number, `Olá! Estou com a proposta nº ${p.number} da RB e quero conversar.`)} />
        </ProposalView>
      </div>
    </main>
  );
}
