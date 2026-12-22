import Image from "next/image";
import { Check } from "lucide-react";
import { dataBR, type Proposal } from "@/lib/proposals";
import { formatBRL } from "@/lib/utils";

/** Documento da proposta: o mesmo no link do cliente e na prévia do painel. */
export function ProposalView({ p, children }: { p: Proposal; children?: React.ReactNode }) {
  const linhas = [p.setup_cents ? ["Implantação", formatBRL(p.setup_cents), "uma vez"] : null, p.month_cents ? ["Mensalidade", formatBRL(p.month_cents), "por mês"] : null].filter(Boolean) as string[][];
  return (
    <article className="overflow-hidden rounded-2xl border border-mist-200 bg-[#fff] text-[#0d3845] print:rounded-none print:border-0">
      <header className="bg-[#0d3845] px-6 py-8 text-[#fff] sm:px-10 sm:py-12">
        <span className="inline-block rounded-lg bg-[#fff] px-3 py-2"><Image src="/brand/logo-rb.png" alt="RB Assessoria & Comunicação" width={1682} height={362} className="h-8 w-auto" /></span>
        <h1 className="mt-8 text-3xl font-bold leading-tight sm:text-4xl">{p.title}</h1>
        <p className="mt-3 text-lg text-[#a8e0dc]">Para {p.client_name}</p>
        <p className="mt-6 text-sm text-[#d6e1e4]">Proposta nº {p.number}, válida até {dataBR(p.valid_until)}</p>
      </header>
      <div className="space-y-10 px-6 py-8 sm:px-10 sm:py-10">
        {p.intro && <p className="max-w-2xl whitespace-pre-wrap text-lg leading-relaxed">{p.intro}</p>}
        <section>
          <h2 className="text-xl font-bold">O que está incluído</h2>
          <div className="mt-4 divide-y divide-[#d6e1e4]">
            {p.items.map((i, k) => (
              <div key={k} className="grid gap-3 py-5 sm:grid-cols-[1fr_auto] sm:gap-8">
                <div>
                  <h3 className="font-semibold">{i.nome}</h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-[#52676e]">{i.inclui.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#13a09b]" aria-hidden />{x}</li>)}</ul>
                </div>
                {p.items.length > 1 && <p className="text-sm text-[#52676e] sm:text-right">{i.setup > 0 && <span className="block">{formatBRL(i.setup)} de implantação</span>}{i.mensal > 0 && <span className="block">{formatBRL(i.mensal)} por mês</span>}</p>}
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-xl bg-[#f0f9f8] p-6">
          <h2 className="text-xl font-bold">Investimento</h2>
          <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-5">
            {linhas.map(([l, v, d]) => <div key={l}><dt className="text-sm text-[#52676e]">{l}</dt><dd className="font-display text-3xl font-bold">{v}<span className="ml-2 font-sans text-sm font-normal text-[#52676e]">{d}</span></dd></div>)}
          </dl>
          {p.month_cents > 0 && p.min_months > 0 && <p className="mt-4 text-sm text-[#52676e]">Permanência mínima de {p.min_months} {p.min_months === 1 ? "mês" : "meses"}.</p>}
        </section>
        {p.conditions && <section><h2 className="text-xl font-bold">Condições</h2><p className="mt-3 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-[#52676e]">{p.conditions}</p></section>}
        {children}
      </div>
    </article>
  );
}
