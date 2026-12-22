import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { PageHeader, Panel } from "@/components/admin/page-header";
import { dataBR, PROPOSAL_STATUS, resumoValores, vencida, type Proposal } from "@/lib/proposals";

export default async function ProposalsPage() {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("proposals").select("*").order("created_at", { ascending: false }).limit(300);
  const lista = (data ?? []) as Proposal[];
  return (
    <>
      <PageHeader title="Propostas" description="Monte a proposta, envie o link e o cliente aceita na própria página. Você recebe o aviso quando ele abre e quando responde."
        actions={<Link href="/admin/propostas/nova" className="btn-dark px-4 py-2.5"><Plus className="h-4 w-4" /> Nova proposta</Link>} />
      <Panel>
        {lista.length ? (
          <ul className="divide-y divide-mist-100">{lista.map((p) => {
            const st = PROPOSAL_STATUS[p.status], venceu = (p.status === "enviada" || p.status === "vista") && vencida(p);
            return <li key={p.id}><Link href={`/admin/propostas/${p.id}`} className="grid gap-1 py-4 hover:bg-mist-50 sm:grid-cols-[1fr_auto] sm:gap-6">
              <span><span className="font-semibold">{p.client_name}</span><span className="block text-sm text-mist-600">Nº {p.number}: {p.title}</span></span>
              <span className="text-sm sm:text-right"><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${venceu ? "bg-red-50 text-red-700" : st.tone}`}>{venceu ? "Vencida" : st.label}</span><span className="block text-mist-600">{resumoValores(p.setup_cents, p.month_cents)}</span><span className="block text-xs text-mist-600">vale até {dataBR(p.valid_until)}</span></span>
            </Link></li>;
          })}</ul>
        ) : <p className="py-6 text-sm text-mist-600">Nenhuma proposta ainda. Crie a primeira aqui ou pela ficha de um lead.</p>}
      </Panel>
    </>
  );
}
