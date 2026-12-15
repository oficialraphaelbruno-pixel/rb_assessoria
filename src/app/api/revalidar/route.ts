import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { CONTENT_TAG } from "@/lib/db/public";

/**
 * Atualiza o cache de todas as páginas públicas com o conteúdo do banco.
 * Chamado pelo deploy (GitHub Actions) com um token novo a cada publicação.
 */
export async function POST(req: Request) {
  const expected = process.env.REVALIDATE_TOKEN || "";
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const ok = expected.length >= 32 && got.length === expected.length && timingSafeEqual(Buffer.from(got), Buffer.from(expected));
  if (!ok) return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  revalidateTag(CONTENT_TAG);
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
