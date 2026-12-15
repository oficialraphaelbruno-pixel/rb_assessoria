import "server-only";
import { createDbClient, createUnconfiguredClient, dbConfigFromEnv } from "@/lib/db/client";

export const CONTENT_TAG = "content";

/**
 * Cliente anônimo para páginas públicas (papel "anon", sujeito às mesmas
 * políticas RLS de antes). As respostas ficam em cache (tag "content") e são
 * invalidadas pelo painel ao publicar — o site atualiza sem novo deploy.
 */
export function createPublicClient() {
  const cfg = dbConfigFromEnv();
  if (!cfg) {
    console.warn("[db] DATA_API_URL/DATA_API_JWT_PRIVATE_KEY ausentes: usando conteúdo padrão.");
    return createUnconfiguredClient({ next: { tags: [CONTENT_TAG], revalidate: 86400 } });
  }
  return createDbClient(cfg, "anon", { fetchInit: { next: { tags: [CONTENT_TAG], revalidate: 86400 } } });
}

/** Cliente anônimo sem cache (formulários e RPCs públicas). */
export function createAnonClient() {
  const cfg = dbConfigFromEnv();
  if (!cfg) throw new Error("Banco não configurado: defina DATA_API_URL e DATA_API_JWT_PRIVATE_KEY.");
  return createDbClient(cfg, "anon", { fetchInit: { cache: "no-store" } });
}
