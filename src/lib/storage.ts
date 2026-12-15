import "server-only";
import { createAdminClient } from "@/lib/db/admin";

/**
 * Armazenamento de arquivos (substitui o Supabase Storage).
 * - driver "db" (padrão, custo zero): bytes no Postgres do Neon (storage.objects);
 * - driver "r2": Cloudflare R2 (binding MEDIA_BUCKET), quando ativado.
 * Buckets: "media" (imagens públicas do site, servidas em /media/...) e
 * "documents" (privado: contratos/propostas, só admin, via rota autenticada).
 */

export type Bucket = "media" | "documents";

const MIME_BY_EXT: Record<string, string> = {
  webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", avif: "image/avif",
  pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  csv: "text/csv", ofx: "application/x-ofx", txt: "text/plain",
};

export function mimeFromName(name: string) {
  return MIME_BY_EXT[name.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";
}

/** Caminho seguro: minúsculas, sem "..", sem barra inicial. */
export function safeObjectName(name: string) {
  return /^[a-z0-9][a-z0-9/._-]{0,250}$/.test(name) && !name.includes("..");
}

export function publicMediaUrl(name: string) {
  return `/media/${name}`;
}

interface R2Like {
  put(key: string, value: ArrayBuffer | Uint8Array, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer>; httpMetadata?: { contentType?: string } } | null>;
  delete(keys: string | string[]): Promise<void>;
}

async function r2(): Promise<R2Like | null> {
  if (process.env.STORAGE_DRIVER !== "r2") return null;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const env = (await getCloudflareContext({ async: true })).env as unknown as { MEDIA_BUCKET?: R2Like };
    return env.MEDIA_BUCKET ?? null;
  } catch {
    return null;
  }
}

function toBase64(bytes: Uint8Array) {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
}

function admin() {
  const db = createAdminClient();
  if (!db) throw new Error("Banco não configurado.");
  return db;
}

export async function putObject(bucket: Bucket, name: string, bytes: Uint8Array, mime: string, owner?: string) {
  if (!safeObjectName(name)) throw new Error("Nome de arquivo inválido.");
  const bin = await r2();
  if (bin) {
    await bin.put(`${bucket}/${name}`, bytes, { httpMetadata: { contentType: mime } });
    const { error } = await admin().rpc("storage_register", { p_bucket: bucket, p_name: name, p_mime: mime, p_size: bytes.byteLength, p_owner: owner ?? null });
    if (error) { await bin.delete(`${bucket}/${name}`); throw new Error(storageError(error.message)); }
    return;
  }
  const { error } = await admin().rpc("storage_write", { p_bucket: bucket, p_name: name, p_mime: mime, p_data_b64: toBase64(bytes), p_owner: owner ?? null });
  if (error) throw new Error(storageError(error.message));
}

function storageError(msg: string) {
  if (msg.includes("mime_not_allowed")) return "Tipo de arquivo não permitido.";
  if (msg.includes("too_large")) return "Arquivo maior que o limite.";
  if (msg.includes("duplicate")) return "Já existe um arquivo com esse nome.";
  return "Falha ao salvar o arquivo.";
}

export async function getObject(bucket: Bucket, name: string): Promise<{ bytes: Uint8Array; mime: string } | null> {
  if (!safeObjectName(name)) return null;
  const bin = await r2();
  if (bin) {
    const obj = await bin.get(`${bucket}/${name}`);
    if (obj) return { bytes: new Uint8Array(await obj.arrayBuffer()), mime: obj.httpMetadata?.contentType || mimeFromName(name) };
  }
  const { data, error } = await admin().rpc("storage_read", { p_bucket: bucket, p_name: name });
  if (error) throw new Error("Falha ao ler o arquivo.");
  if (typeof data !== "string" || !data) return null;
  const bytes = Uint8Array.from(Buffer.from(data, "base64"));
  return { bytes, mime: mimeFromName(name) };
}

export async function removeObjects(bucket: Bucket, names: string[]) {
  const valid = names.filter(safeObjectName);
  if (!valid.length) return;
  const bin = await r2();
  if (bin) await bin.delete(valid.map((n) => `${bucket}/${n}`));
  await admin().rpc("storage_remove", { p_bucket: bucket, p_names: valid });
}
