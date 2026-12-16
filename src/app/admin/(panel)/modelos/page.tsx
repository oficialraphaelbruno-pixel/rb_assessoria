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
      <ModelGrid models={cards} categories={DEMO_CATEGORIES} />
    </>
  );
}
