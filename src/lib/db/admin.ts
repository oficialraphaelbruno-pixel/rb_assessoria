import "server-only";
import { createDbClient, dbConfigFromEnv } from "@/lib/db/client";

/**
 * Cliente de serviço (papel service_role, ignora RLS). Uso exclusivo em rotas
 * de servidor que precisam escrever dados de visitantes (chatbot, webhooks,
 * rotina diária, arquivos). Retorna null se o banco não estiver configurado.
 */
export function createAdminClient() {
  const cfg = dbConfigFromEnv();
  if (!cfg) return null;
  return createDbClient(cfg, "service_role", { fetchInit: { cache: "no-store" } });
}
