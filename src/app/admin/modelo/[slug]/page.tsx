import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoSite } from "@/components/admin/demo-site";
import { requireStaff } from "@/lib/auth";
import { getDemoModel } from "@/lib/demo-models";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const m = getDemoModel((await params).slug);
  return { title: m ? `${m.brand} (modelo)` : "Modelo", robots: { index: false, follow: false } };
}

/** Modelo em tela cheia (fora do layout do painel), protegido por login. */
export default async function ModeloPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaff();
  const m = getDemoModel((await params).slug);
  if (!m) notFound();
  return <DemoSite m={m} />;
}

