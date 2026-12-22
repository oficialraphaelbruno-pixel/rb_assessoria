import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Globe } from "lucide-react";
import { Instagram } from "@/components/ui/brand-icons";
import { PageHero } from "@/components/site/page-hero";
import { CmsImage } from "@/components/site/blocks";
import { getPortfolio, getPortfolioClient } from "@/lib/content";
import { safeUrl } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getPortfolioClient((await params).slug);
  if (!c) return {};
  return { title: `${c.name} — Clientes & Projetos`, description: c.summary || c.description.slice(0, 160), alternates: { canonical: `/clientes-e-projetos/${c.slug}` },
    openGraph: c.cover_url ? { images: [c.cover_url] } : undefined };
}

export default async function ClientPage({ params }: Props) {
  const c = await getPortfolioClient((await params).slug);
  if (!c) notFound();
  const todos = await getPortfolio();
  const proximo = todos.length > 1 ? todos[(todos.findIndex((x) => x.slug === c.slug) + 1) % todos.length] : null;
  const ig = safeUrl(c.instagram_url);
  const site = safeUrl(c.website_url);
  const links = c.extra_links.map((l) => ({ ...l, url: safeUrl(l.url) })).filter((l) => l.url);

  return (
    <>
      <PageHero eyebrow={c.segment ?? "Projeto"} title={c.name} text={c.summary} crumbs={[{ href: "/clientes-e-projetos", label: "Clientes & Projetos" }, { href: `/clientes-e-projetos/${c.slug}`, label: c.name }]}>
        <div className="mt-8 flex flex-wrap gap-3">
          {ig && <a href={ig} target="_blank" rel="noopener noreferrer" className="btn-primary"><Instagram className="h-4 w-4" aria-hidden /> Ver Instagram</a>}
          {site && <a href={site} target="_blank" rel="noopener noreferrer" className="btn-ghost text-white"><Globe className="h-4 w-4" aria-hidden /> Visitar site</a>}
        </div>
      </PageHero>

      <section className="section pb-0 sm:pb-0">
        <div className="container-rb">
          {c.cover_url && <CmsImage src={c.cover_url} alt={`Projeto ${c.name}`} className="aspect-[16/10] w-full rounded-xl2 border border-mist-200" priority sizes="(min-width:1280px) 1200px, 100vw" />}
          <div className="mt-12 grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="text-2xl font-bold text-navy-800">O trabalho</h2>
              {c.description && <div className="mt-4 max-w-[65ch] space-y-4 text-lg leading-relaxed text-mist-600">{c.description.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>}
            </div>
            <aside className="space-y-8 lg:col-span-5">
              {!c.cover_url && c.logo_url && <CmsImage src={c.logo_url} alt={`Logo ${c.name}`} fit="contain" className="h-32 w-full" sizes="300px" />}
              {c.services.length > 0 && (
                <div>
                  <h2 className="text-2xl font-bold text-navy-800">O que a RB faz</h2>
                  <ul className="mt-4 divide-y divide-mist-200 border-y border-mist-200">{c.services.map((s) => <li key={s} className="flex items-center gap-3 py-3 text-navy-800"><Check className="h-4 w-4 shrink-0 text-teal-600" aria-hidden />{s}</li>)}</ul>
                </div>
              )}
              {links.length > 0 && (
                <div>
                  <h2 className="font-bold text-navy-800">Links</h2>
                  <ul className="mt-3 space-y-2">{links.map((l) => <li key={l.url}><a href={l.url!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-teal-600 hover:underline">{l.label} <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a></li>)}</ul>
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>

      {c.metrics.length > 0 && (
        <section className="mt-16 bg-navy-800 py-14 text-white">
          <div className="container-rb">
            <h2 className="text-2xl font-bold">Resultados acompanhados</h2>
            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
              {c.metrics.map((m) => <div key={m.label} className="flex flex-col-reverse justify-end border-t border-white/25 pt-4"><dt className="mt-1 text-white/75">{m.label}</dt><dd className="font-display text-2xl font-bold sm:text-3xl">{m.value}</dd></div>)}
            </dl>
            {c.metrics_source && <p className="mt-8 text-sm text-white/70">{c.metrics_source}</p>}
          </div>
        </section>
      )}

      <section className="section pt-0 sm:pt-0">
        {c.gallery.length > 0 && (
          <div className="container-rb mt-16">
            <h2 className="text-2xl font-bold text-navy-800">Galeria</h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
              {c.gallery.map((g, i) => (
                <li key={i}>
                  <a href={safeUrl(g.url) ?? "#"} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl2">
                    <CmsImage src={g.url} alt={g.alt || `${c.name} — imagem ${i + 1}`} className="aspect-square w-full transition duration-500 hover:scale-105" sizes="(min-width:768px) 33vw, 50vw" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="container-rb pt-16">
          <div className="flex flex-col gap-6 rounded-xl2 bg-mist-50 p-8 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-xl font-bold text-navy-800">Quer um trabalho assim para a sua marca?</p>
            <Link href="/contato" className="btn-primary shrink-0">Pedir orçamento</Link>
          </div>
          <nav aria-label="Outros projetos" className="mt-10 flex flex-wrap justify-between gap-4">
            <Link href="/clientes-e-projetos" className="inline-flex items-center gap-2 font-semibold text-teal-600 hover:underline"><ArrowLeft className="h-4 w-4" aria-hidden /> Todos os projetos</Link>
            {proximo && <Link href={`/clientes-e-projetos/${proximo.slug}`} className="inline-flex items-center gap-2 font-semibold text-teal-600 hover:underline">Próximo: {proximo.name} <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
          </nav>
        </div>
      </section>
    </>
  );
}
