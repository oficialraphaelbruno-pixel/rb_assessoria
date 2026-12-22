import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { PageHeader, Panel } from "@/components/admin/page-header";
import { ProposalForm, type CatalogItem } from "@/components/admin/proposal-form";
import { UUID } from "@/lib/admin/parse";
import { CONDICOES_PADRAO, dataBR, somaDias, type ProposalItem } from "@/lib/proposals";
import { textoDesconto, type Sugestao } from "@/lib/captacao";

export default async function NewProposal({ searchParams }: { searchParams: Promise<{ lead?: string; item?: string; desconto?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const db = await createClient();
  const [{ data: lead }, { data: itens }] = await Promise.all([
    q.lead && UUID.test(q.lead) ? db.from("leads").select("id, name, company, agent_suggestion").eq("id", q.lead).maybeSingle() : Promise.resolve({ data: null }),
    db.from("price_items").select("*").eq("active", true).order("sort_order"),
  ]);
  const catalogo = (itens ?? []) as CatalogItem[];
  const s = lead?.agent_suggestion as Sugestao | null | undefined;
  const base = catalogo.find((i) => i.id === (q.item ?? s?.itemId));
  const d = q.desconto === "1" && s?.desconto && s.itemId === base?.id ? s.desconto : null;
  // desconto na implantação muda o valor do item; na 1ª mensalidade vira condição escrita
  const items: ProposalItem[] = base ? [{ nome: base.name, inclui: base.includes, setup: d?.sobre === "implantacao" ? d.por : base.setup_cents ?? 0, mensal: base.month_cents ?? 0 }] : [];
  const cliente = (lead?.company || lead?.name || "") as string;
  return (
    <>
      <PageHeader title="Nova proposta" back={{ href: "/admin/propostas", label: "Propostas" }} description="Os preços vêm da sua tabela. Ajuste o que quiser antes de salvar. O cliente só vê depois que você liberar o link." />
      <Panel>
        <ProposalForm id={null} catalogo={catalogo} inicial={{
          leadId: lead?.id ?? null, clientName: cliente, title: base ? base.name : "", intro: cliente ? `Esta é a proposta da RB para ${cliente}. Aqui estão as entregas, os valores e como começamos.` : "",
          items, minMonths: base?.kind === "mensal" ? 3 : 0, validUntil: d ? d.ate : somaDias(15), conditions: d ? `${textoDesconto(d)}\n${CONDICOES_PADRAO}` : CONDICOES_PADRAO,
        }} aviso={d ? `Desconto aplicado: a condição vale até ${dataBR(d.ate)}.` : undefined} />
      </Panel>
    </>
  );
}
