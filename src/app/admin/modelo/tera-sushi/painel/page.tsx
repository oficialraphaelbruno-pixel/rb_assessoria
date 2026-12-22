import type { Metadata } from "next";
import { TeraPainel } from "@/components/tera/tera-painel";
import { requireStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Painel do Tera Sushi (proposta)", robots: { index: false, follow: false } };

export default async function Page() {
  await requireStaff();
  return <TeraPainel />;
}
