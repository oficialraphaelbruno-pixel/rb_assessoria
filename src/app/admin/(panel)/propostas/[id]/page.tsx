import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { PageHeader, Panel } from "@/components/admin/page-header";
import { ActionButton } from "@/components/admin/action-button";
import { ProposalForm, type CatalogItem } from "@/components/admin/proposal-form";
import { ProposalSend } from "@/components/admin/proposal-send";
import { ProposalView } from "@/components/proposal-view";
import { cancelProposal } from "@/lib/admin/proposal-actions";
import { convertLeadToClient } from "@/lib/admin/crm-actions";
import { UUID } from "@/lib/admin/parse";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/content";
import { outreachWhatsappLink, type OutreachLead } from "@/lib/outreach";
import { editavel, mensagemProposta, PROPOSAL_STATUS, vencida, type Proposal } from "@/lib/proposals";

const quando = (d: string | null) => (d ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : null);

export default async function ProposalAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = await createClient();
  const { data } = await db.from("proposals").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const p = data as Proposal;
  const [{ data: lead }, { data: itens }, s] = await Promise.all([
    p.lead_id ? db.from("leads").select("id, name, company, city, segment, audience, phone, crm_client_id").eq("id", p.lead_id).maybeSingle() : Promise.resolve({ data: null }),
    db.from("price_items").select("*").eq("active", true).order("sort_order"),
    getSettings(),
  ]);
  const url = `${env.siteUrl}/proposta/${p.token}`;
  const msg = mensagemProposta(p, url, (s.founder.name || "Raphael").split(" ")[0]);
  const linha = [["Enviada", quando(p.sent_at)], ["Aberta pela primeira vez", quando(p.first_viewed_at)], ["Vezes aberta", p.views ? String(p.views) : null], ["Aceita", p.accepted_at && `${quando(p.accepted_at)}, por ${p.accepted_name}`], ["Recusada", p.declined_at && `${quando(p.declined_at)}. ${p.decline_reason ?? "Sem motivo informado."}`]].filter(([, v]) => v);
  return (
    <>
      <PageHeader title={`Proposta nº ${p.number}: ${p.client_name}`} back={{ href: "/admin/propostas", label: "Propostas" }} description={vencida(p) && editavel(p.status) ? "Vencida. Ajuste a validade para reabrir." : PROPOSAL_STATUS[p.status].label}
        actions={<>
          {lead && <Link href={`/admin/leads/${lead.id}`} className="btn-ghost px-4 py-2 text-xs">Ficha do lead</Link>}
          {p.status === "aceita" && lead && !lead.crm_client_id && <ActionButton variant="primary" action={convertLeadToClient.bind(null, lead.id)} confirm="Criar o cliente no CRM com a mensalidade desta proposta?">Converter em cliente</ActionButton>}
          {editavel(p.status) && <ActionButton variant="danger" action={cancelProposal.bind(null, id)} confirm="Cancelar esta proposta? O link para de funcionar.">Cancelar</ActionButton>}
        </>} />
      <div className="space-y-6">
        {editavel(p.status) && p.status !== "recusada" && <Panel title="Enviar ao cliente"><ProposalSend key={p.version} id={id} url={url} message={msg} href={lead ? outreachWhatsappLink(lead as OutreachLead, msg) : null} liberada={p.status !== "rascunho"} /></Panel>}
        {linha.length > 0 && <Panel title="Andamento"><dl className="grid gap-3 text-sm sm:grid-cols-2">{linha.map(([l, v]) => <div key={l}><dt className="text-xs text-mist-600">{l}</dt><dd>{v}</dd></div>)}</dl></Panel>}
        <ProposalView p={p} />
        {editavel(p.status) && <details className="rounded-2xl border border-mist-200 bg-white p-6" open={p.status === "recusada"}><summary className="cursor-pointer font-bold">Editar proposta</summary><div className="mt-5"><p className="mb-4 text-sm text-mist-600">{p.status === "recusada" ? "Ao salvar, ela volta para rascunho e você pode enviar de novo pelo mesmo link." : "O link continua o mesmo e mostra sempre a última versão."}</p>
          <ProposalForm key={p.version} id={id} catalogo={(itens ?? []) as CatalogItem[]} inicial={{ leadId: p.lead_id, clientName: p.client_name, title: p.title, intro: p.intro ?? "", items: p.items, minMonths: p.min_months, validUntil: p.valid_until, conditions: p.conditions ?? "" }} /></div></details>}
      </div>
    </>
  );
}
