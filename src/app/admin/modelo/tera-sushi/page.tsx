import type { Metadata } from "next";
import { TeraSite } from "@/components/tera/tera-site";
import { requireStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tera Sushi (proposta)", robots: { index: false, follow: false } };

export default async function Page() {
  await requireStaff();
  return <TeraSite />;
}
