import Link from "next/link";
import { ExternalLink, Scissors, Sparkles, Trophy } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { requireStaff } from "@/lib/auth";
import { DEMO_MODELS } from "@/lib/demo-models";

const ICON = { Scissors, Sparkles, Trophy } as Record<string, typeof Scissors>;

export const metadata = { title: "Modelos de site" };

/** Sites de exemplo para mostrar a prospects (somente no painel, com login). */
export default async function ModelosPage() {
  await requireStaff();
  return (
    <>
      <PageHeader title="Modelos de site" description="Exemplos prontos para apresentar a barbearias, clínicas de estética e escolinhas. Abra no celular e mostre ao prospect. Nomes, preços e depoimentos são fictícios." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {DEMO_MODELS.map((m) => {
          const I = ICON[m.icon] ?? Sparkles;
          return (
            <Link key={m.slug} href={`/admin/modelo/${m.slug}`} target="_blank" className="card group overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-lg">
              <div className="flex h-36 items-center justify-center" style={{ background: m.theme.gradient }}>
                <span className="grid h-16 w-16 place-items-center rounded-full" style={{ background: m.theme.primary, color: m.theme.onPrimary }}><I className="h-8 w-8" /></span>
              </div>
              <div className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-mist-600">{m.segment}</p>
                <h2 className="mt-1 text-lg font-bold text-navy-800">{m.brand}</h2>
                <p className="mt-2 text-sm text-mist-600">{m.description}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 group-hover:underline">Abrir modelo <ExternalLink className="h-4 w-4" /></span>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
