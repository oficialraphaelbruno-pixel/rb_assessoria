import Link from "next/link";
import { Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { PageHeader, Panel } from "@/components/admin/page-header";
import { ActionButton } from "@/components/admin/action-button";
import { publishPlanPrice } from "@/lib/admin/proposal-actions";
import { Markdown } from "@/lib/markdown";
import { formatBRL } from "@/lib/utils";

interface Item { id: string; kind: string; name: string; summary: string | null; includes: string[]; setup_cents: number | null; month_cents: number | null; min_setup_cents: number | null; min_month_cents: number | null; setup_hours: number | null; month_hours: number | null; market: string | null; plan_id: string | null; active: boolean }

const porHora = (c: number | null, h: number | null) => (c && h ? `rende ${formatBRL(Math.round(c / h))} por hora em ${h} h` : null);

/** Texto com links no formato [nome](https://…). Só aceita https. */
function Ref({ t }: { t: string }) {
  return <>{t.split(/(\[[^\]]+\]\(https:\/\/[^)\s]+\))/g).map((p, i) => { const m = p.match(/^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/); return m ? <a key={i} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-teal-600 underline">{m[1]}</a> : p; })}</>;
}

export default async function PricesPage() {
  await requireAdmin();
  const db = await createClient();
  const [{ data: itens }, { data: nota }, { data: plans }] = await Promise.all([
    db.from("price_items").select("*").order("sort_order"),
    db.from("private_notes").select("title, content, updated_at").eq("key", "analise_precos").maybeSingle(),
    db.from("plans").select("id, price_cents"),
  ]);
  const noSite = new Map((plans ?? []).map((p) => [p.id, p.price_cents as number | null]));
  const lista = (kind: string) => ((itens ?? []) as Item[]).filter((i) => i.kind === kind).map((i) => {
    const atual = i.plan_id ? noSite.get(i.plan_id) : undefined;
    return (
      <li key={i.id} className={`grid gap-4 py-5 lg:grid-cols-[1fr_260px] ${i.active ? "" : "opacity-60"}`}>
        <div>
          <Link href={`/admin/precos/${i.id}`} className="font-semibold hover:text-teal-600">{i.name}</Link>{!i.active && <span className="ml-2 text-xs">inativo</span>}
          {i.summary && <p className="mt-1 text-sm text-mist-600">{i.summary}</p>}
          <p className="mt-2 text-sm text-mist-600">{i.includes.join(", ")}</p>
          {i.market && <p className="mt-2 text-xs leading-relaxed text-mist-600"><strong>Mercado:</strong> <Ref t={i.market} /></p>}
        </div>
        <div className="space-y-1 text-sm lg:text-right">
          {i.setup_cents ? <p><strong className="text-lg">{formatBRL(i.setup_cents)}</strong> de implantação<span className="block text-xs text-mist-600">mínimo {formatBRL(i.min_setup_cents)}</span></p> : null}
          {i.month_cents ? <p><strong className="text-lg">{formatBRL(i.month_cents)}</strong> por mês<span className="block text-xs text-mist-600">mínimo {formatBRL(i.min_month_cents)}</span></p> : null}
          <p className="text-xs text-mist-600">{[porHora(i.setup_cents, i.setup_hours), porHora(i.month_cents, i.month_hours)].filter(Boolean).join("; ")}</p>
          <div className="flex flex-wrap gap-2 pt-2 lg:justify-end">
            <Link href={`/admin/precos/${i.id}`} className="btn-ghost px-4 py-2 text-xs">Editar</Link>
            {i.plan_id && (atual == null
              ? <ActionButton variant="primary" action={publishPlanPrice.bind(null, i.id, true)} confirm={`Mostrar ${formatBRL(i.month_cents)} por mês em “${i.name}” na página pública de planos?`}>Mostrar no site</ActionButton>
              : <><ActionButton action={publishPlanPrice.bind(null, i.id, false)}>Tirar do site</ActionButton>{atual !== i.month_cents && <ActionButton variant="primary" action={publishPlanPrice.bind(null, i.id, true)}>Atualizar no site</ActionButton>}</>)}
          </div>
          {i.plan_id && <p className="text-xs text-mist-600">No site: {atual == null ? "sob consulta" : `${formatBRL(atual)} por mês`}</p>}
        </div>
      </li>
    );
  });
  return (
    <>
      <PageHeader title="Tabela de preços" description="Só você vê esta página. Os mínimos não aparecem para o cliente. O agente e as propostas usam estes valores."
        actions={<Link href="/admin/precos/novo" className="btn-dark px-4 py-2.5"><Plus className="h-4 w-4" /> Novo item</Link>} />
      <div className="space-y-6">
        {nota?.content && <Panel title={nota.title}><div className="max-w-3xl text-sm"><Markdown source={nota.content} /></div></Panel>}
        <Panel title="Planos mensais"><ul className="divide-y divide-mist-100">{lista("mensal")}</ul></Panel>
        <Panel title="Projetos e serviços avulsos"><ul className="divide-y divide-mist-100">{lista("projeto")}</ul></Panel>
        {!itens?.length && <p className="text-sm text-mist-600">Nenhum item cadastrado. Comece pelo que você mais vende.</p>}
      </div>
    </>
  );
}
