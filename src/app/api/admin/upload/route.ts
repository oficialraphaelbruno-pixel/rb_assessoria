import { NextResponse } from "next/server";
import { getStaff } from "@/lib/auth";
import { createClient } from "@/lib/db/server";
import { putObject, publicMediaUrl, removeObjects } from "@/lib/storage";
import { sameOrigin } from "@/lib/security";
import { slugify } from "@/lib/utils";

/**
 * Upload de arquivos do painel (substitui o upload direto ao Supabase Storage).
 * - bucket "media": imagens (equipe), já otimizadas no navegador; registra na biblioteca;
 * - bucket "documents": documentos privados (somente admin).
 */
const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];
const DOC_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/csv", "application/x-ofx", "text/plain"];
const MEDIA_MAX = 8 * 1024 * 1024;
const DOC_MAX = Number(process.env.DOCUMENT_MAX_MB || (process.env.STORAGE_DRIVER === "r2" ? 20 : 10)) * 1024 * 1024;
const DOC_KINDS = ["contrato", "proposta", "briefing", "nota_fiscal", "extrato", "outro"];

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!(await sameOrigin())) return fail("Origem inválida.", 403);
  const staff = await getStaff();
  if (!staff) return fail("Sem permissão.", 401);
  let fd: FormData;
  try { fd = await req.formData(); } catch { return fail("Envio inválido."); }
  const bucket = String(fd.get("bucket") || "");
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return fail("Selecione um arquivo.");
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "bin";
  const base = slugify(file.name.replace(/\.[^.]+$/, "")).slice(0, 60) || "arquivo";
  const rand = crypto.randomUUID().slice(0, 8);
  const year = new Date().getFullYear();

  if (bucket === "media") {
    const type = file.type;
    if (!MEDIA_TYPES.includes(type)) return fail("Formato não suportado. Use JPG, PNG, WebP, AVIF ou GIF.");
    if (file.size > MEDIA_MAX) return fail("A imagem passou de 8 MB.");
    const category = slugify(String(fd.get("category") || "geral")).slice(0, 40) || "geral";
    const path = `${category}/${year}/${rand}-${base}.${ext}`;
    try { await putObject("media", path, new Uint8Array(await file.arrayBuffer()), type, staff.id); }
    catch (e) { return fail((e as Error).message); }
    const db = await createClient();
    const num = (k: string) => { const n = Number(fd.get(k)); return Number.isFinite(n) && n > 0 ? Math.round(n) : null; };
    const { data, error } = await db.from("media").insert({
      path, url: publicMediaUrl(path), name: String(fd.get("name") || file.name).slice(0, 200), category,
      alt: String(fd.get("alt") || "").slice(0, 300), mime: type, size_bytes: file.size,
      width: num("width"), height: num("height"), created_by: staff.id,
    }).select("*").single();
    if (error) { await removeObjects("media", [path]); return fail("Arquivo enviado, mas não foi possível registrar na biblioteca."); }
    return NextResponse.json(data);
  }

  if (bucket === "documents") {
    if (staff.role !== "admin") return fail("Somente administradores.", 403);
    const type = file.type || "application/octet-stream";
    if (!DOC_TYPES.includes(type)) return fail("Tipo de arquivo não permitido.");
    if (file.size > DOC_MAX) return fail(`Máximo de ${Math.round(DOC_MAX / 1024 / 1024)} MB.`);
    const kind = String(fd.get("kind") || "outro");
    const path = `${DOC_KINDS.includes(kind) ? kind : "outro"}/${year}/${rand}-${base}.${ext}`;
    try { await putObject("documents", path, new Uint8Array(await file.arrayBuffer()), type, staff.id); }
    catch (e) { return fail((e as Error).message); }
    return NextResponse.json({ path });
  }
  return fail("Destino inválido.");
}
