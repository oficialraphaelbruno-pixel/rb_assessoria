import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ArrowLeft, Award, Baby, CalendarCheck, Check, Clock, Crown, Droplets, Flower2, Gift, Hand, Heart, Image as ImageIcon,
  MapPin, Medal, MessageCircle, Phone, Scissors, ShieldCheck, Shirt, Sparkles, Star, Timer, Trophy, Users,
} from "lucide-react";
import { Instagram } from "@/components/ui/brand-icons";
import type { DemoIcon, DemoModel } from "@/lib/demo-models";

const ICONS: Record<DemoIcon, typeof Scissors> = {
  Scissors, Sparkles, Trophy, CalendarCheck, Clock, ShieldCheck, Crown, Award, Users, Shirt, Heart, Flower2, Timer, Gift, Droplets, Hand, Medal, Baby, Star,
};

/**
 * Site de demonstração (leve, sem JavaScript no navegador) para mostrar ao
 * prospect. Cores e textos vêm de src/lib/demo-models.ts.
 */
export function DemoSite({ m }: { m: DemoModel }) {
  const t = m.theme;
  const vars = { "--p": t.primary, "--op": t.onPrimary, "--dk": t.dark, "--soft": t.soft, "--tx": t.text, "--grad": t.gradient } as CSSProperties;
  const BrandIcon = ICONS[m.icon];
  const btn = "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition hover:opacity-90";

  return (
    <div style={vars} className="min-h-screen bg-white text-[var(--tx)]">
      {/* Faixa da RB: deixa claro que é um modelo */}
      <div className="sticky top-0 z-50 flex items-center justify-between gap-3 bg-[#0d3845] px-4 py-2 text-xs text-white">
        <Link href="/admin/modelos" className="inline-flex items-center gap-1.5 text-white/80 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> Modelos</Link>
        <span className="truncate text-center text-white/80">Modelo de demonstração <strong className="text-white">RB Assessoria</strong> • dados fictícios</span>
        <span className="hidden text-white/60 sm:inline">{m.segment}</span>
      </div>

      {/* Topo */}
      <header className="bg-[var(--dk)] text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <span className="flex items-center gap-2 text-lg font-bold"><span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--p)] text-[var(--op)]"><BrandIcon className="h-5 w-5" /></span>{m.brand}</span>
          <nav className="hidden gap-6 text-sm text-white/80 md:flex">
            <a href="#servicos" className="hover:text-white">{m.servicesTitle}</a>
            <a href="#planos" className="hover:text-white">{m.plansTitle}</a>
            <a href="#galeria" className="hover:text-white">Galeria</a>
            <a href="#contato" className="hover:text-white">Contato</a>
          </nav>
          <a href="#contato" className={`${btn} hidden bg-[var(--p)] py-2 text-[var(--op)] sm:inline-flex`}>{m.hero.cta}</a>
        </div>
        {/* Destaque principal */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 opacity-40" style={{ background: "var(--grad)" }} aria-hidden />
          <div className="relative mx-auto max-w-6xl px-5 py-16 sm:py-24">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--p)]">{m.hero.eyebrow}</p>
            <h1 className="mt-4 max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">{m.hero.title}</h1>
            <p className="mt-5 max-w-xl text-base text-white/80 sm:text-lg">{m.hero.text}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#contato" className={`${btn} bg-[var(--p)] text-[var(--op)]`}><MessageCircle className="h-4 w-4" />{m.hero.cta}</a>
              <a href="#servicos" className={`${btn} border border-white/30 text-white`}>{m.hero.secondary}</a>
            </div>
          </div>
        </section>
      </header>

      {/* Diferenciais */}
      <section className="mx-auto grid max-w-6xl gap-4 px-5 py-12 sm:grid-cols-3">
        {m.highlights.map((h) => {
          const I = ICONS[h.icon];
          return (
            <div key={h.title} className="rounded-2xl border border-black/5 bg-[var(--soft)] p-6">
              <I className="h-7 w-7 text-[var(--p)]" />
              <h3 className="mt-3 font-bold">{h.title}</h3>
              <p className="mt-1 text-sm opacity-75">{h.text}</p>
            </div>
          );
        })}
      </section>

      {/* Serviços / categorias */}
      <section id="servicos" className="bg-[var(--soft)] py-14">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-extrabold">{m.servicesTitle}</h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {m.services.map((s) => (
              <li key={s.name} className="flex items-start justify-between gap-4 rounded-xl bg-white p-5 shadow-sm">
                <span><span className="block font-semibold">{s.name}</span><span className="text-sm opacity-70">{s.detail}</span></span>
                <span className="shrink-0 rounded-full bg-[var(--p)] px-3 py-1 text-sm font-bold text-[var(--op)]">{s.price}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Horários (escolinha) */}
      {m.schedule && (
        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-3xl font-extrabold">{m.schedule.title}</h2>
          <div className="mt-8 overflow-hidden rounded-2xl border border-black/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--dk)] text-white"><tr><th className="p-3">Categoria</th><th className="p-3">Dias</th><th className="p-3">Horário</th></tr></thead>
              <tbody>
                {m.schedule.rows.map((r, i) => (
                  <tr key={r.label} className={i % 2 ? "bg-[var(--soft)]" : "bg-white"}><td className="p-3 font-semibold">{r.label}</td><td className="p-3">{r.days}</td><td className="p-3">{r.time}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Planos / pacotes */}
      <section id="planos" className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-3xl font-extrabold">{m.plansTitle}</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {m.plans.map((p) => (
            <div key={p.name} className={`rounded-2xl p-7 ${p.featured ? "bg-[var(--dk)] text-white shadow-xl" : "border border-black/10 bg-white"}`}>
              {p.featured && <span className="mb-3 inline-block rounded-full bg-[var(--p)] px-3 py-1 text-xs font-bold text-[var(--op)]">Mais escolhido</span>}
              <h3 className="text-xl font-bold">{p.name}</h3>
              <p className="mt-2"><span className="text-4xl font-extrabold">{p.price}</span> <span className="opacity-70">{p.period}</span></p>
              <ul className="mt-5 space-y-2 text-sm">
                {p.items.map((i) => <li key={i} className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-[var(--p)]" />{i}</li>)}
              </ul>
              <a href="#contato" className={`${btn} mt-6 w-full bg-[var(--p)] text-[var(--op)]`}>Quero esse</a>
            </div>
          ))}
        </div>
      </section>

      {/* Galeria (espaços para as fotos do cliente) */}
      <section id="galeria" className="bg-[var(--soft)] py-14">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="text-3xl font-extrabold">Galeria</h2>
          <p className="mt-2 text-sm opacity-70">No site real, aqui entram as fotos do seu espaço e dos seus trabalhos.</p>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {m.gallery.map((g) => (
              <div key={g} className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl text-center text-sm font-medium text-white" style={{ background: "var(--grad)" }}>
                <ImageIcon className="h-6 w-6 opacity-80" /><span className="px-2">{g}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Depoimentos */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="text-3xl font-extrabold">Quem conhece, recomenda</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {m.testimonials.map((d, i) => (
            <figure key={i} className="rounded-2xl border border-black/10 p-6">
              <div className="flex gap-0.5 text-[var(--p)]">{[0, 1, 2, 3, 4].map((s) => <Star key={s} className="h-4 w-4 fill-current" />)}</div>
              <blockquote className="mt-3 text-sm">“{d.text}”</blockquote>
              <figcaption className="mt-3 text-xs font-semibold opacity-60">{d.name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Perguntas frequentes */}
      <section className="bg-[var(--soft)] py-14">
        <div className="mx-auto max-w-3xl px-5">
          <h2 className="text-3xl font-extrabold">Perguntas frequentes</h2>
          <div className="mt-6 space-y-3">
            {m.faq.map((f) => (
              <details key={f.q} className="rounded-xl bg-white p-5 shadow-sm">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-2 text-sm opacity-75">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Contato */}
      <section id="contato" className="bg-[var(--dk)] py-16 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold">{m.finalCta.title}</h2>
            <p className="mt-3 text-white/80">{m.finalCta.text}</p>
            <span className={`${btn} mt-6 bg-[var(--p)] text-[var(--op)]`}><MessageCircle className="h-4 w-4" />{m.finalCta.button}</span>
            <p className="mt-3 text-xs text-white/50">No site real, este botão abre o WhatsApp da empresa com a mensagem pronta.</p>
          </div>
          <ul className="space-y-4 text-sm text-white/85">
            <li className="flex gap-3"><MapPin className="h-5 w-5 shrink-0 text-[var(--p)]" />{m.contact.address}</li>
            <li className="flex gap-3"><Clock className="h-5 w-5 shrink-0 text-[var(--p)]" />{m.contact.hours}</li>
            <li className="flex gap-3"><Phone className="h-5 w-5 shrink-0 text-[var(--p)]" />{m.contact.phone}</li>
            <li className="flex gap-3"><Instagram className="h-5 w-5 shrink-0 text-[var(--p)]" />{m.contact.instagram}</li>
            <li className="flex aspect-[16/7] items-center justify-center rounded-xl border border-white/15 text-xs text-white/50"><MapPin className="mr-2 h-4 w-4" />Mapa do Google aqui</li>
          </ul>
        </div>
      </section>

      <footer className="bg-black py-5 text-center text-xs text-white/50">
        {m.brand} • Site de exemplo desenvolvido por <span className="text-white/80">RB Assessoria &amp; Comunicação</span>
      </footer>

      {/* Botão flutuante de WhatsApp (ilustrativo no modelo) */}
      <a href="#contato" aria-label="WhatsApp" className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-white shadow-lg"><MessageCircle className="h-7 w-7" /></a>
    </div>
  );
}
