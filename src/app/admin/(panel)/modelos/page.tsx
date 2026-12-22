import Link from "next/link";
import { PageHeader } from "@/components/admin/page-header";
import { ModelGrid } from "@/components/admin/model-grid";
import { requireStaff } from "@/lib/auth";
import { DEMO_CATEGORIES, DEMO_MODELS } from "@/lib/demo-models";

export const metadata = { title: "Modelos de site" };

/** Sites de exemplo para mostrar a prospects (somente no painel, com login). */
export default async function ModelosPage() {
  await requireStaff();
  const cards = DEMO_MODELS.map(({ slug, segment, category, pitch, brand, description, icon, theme, heroImage }) => ({ slug, segment, category, pitch, brand, description, icon, theme, heroImage }));
  return (
    <>
      <PageHeader title="Modelos de site" description="Exemplos prontos para apresentar a prospects. Abra no celular e mostre ao cliente. Nomes, preços e depoimentos são fictícios." />
      <section className="mb-6 flex flex-col gap-5 rounded-2xl border border-mist-200 bg-white p-5 sm:flex-row sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/clientes/tera/logo.svg" alt="" width={112} height={109} className="rounded-xl bg-white p-2" />
        <div className="flex-1">
          <h2 className="text-lg font-bold text-navy-800">Tera Sushi, prospecto prioritário</h2>
          <p className="mt-1 text-sm text-mist-600">Site completo com o cardápio real, painel de pedidos e financeiro, mensagens de abordagem e roteiro de venda.</p>
        </div>
        <Link href="/admin/modelos/tera-sushi" className="btn-primary px-5 py-2.5 text-sm">Abrir Tera Sushi</Link>
      </section>
      <ModelGrid models={cards} categories={DEMO_CATEGORIES} />
    </>
  );
}
