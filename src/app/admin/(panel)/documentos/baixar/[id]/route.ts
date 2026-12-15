import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { getObject } from "@/lib/storage";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Download de documento privado: somente admin, registrado na auditoria. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const staff = await requireAdmin();
  const { id } = await ctx.params;
  if (!UUID.test(id)) return new Response("Documento inválido.", { status: 400 });
  const db = await createClient();
  const { data: doc } = await db.from("documents").select("path, name, mime").eq("id", id).single();
  if (!doc) return new Response("Documento não encontrado.", { status: 404 });
  const obj = await getObject("documents", doc.path);
  if (!obj) return new Response("Arquivo não encontrado.", { status: 404 });
  await db.from("audit_log").insert({ actor: staff.id, action: "download", entity: "documents", entity_id: id });
  const filename = String(doc.name || "documento").replace(/[^\w.\- ]+/g, "_").slice(0, 120);
  return new Response(obj.bytes as BodyInit, {
    headers: {
      "content-type": doc.mime || obj.mime,
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
