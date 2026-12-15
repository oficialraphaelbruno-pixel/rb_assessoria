import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import kvTagCache from "./cloudflare/kv-tag-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

/**
 * Cache no plano gratuito da Cloudflare:
 * - páginas e consultas em cache ficam no KV (gratuito: 100 mil leituras e 1 mil gravações/dia);
 * - revalidateTag("content") do painel grava no mesmo KV (cloudflare/kv-tag-cache.ts);
 * - regeneração em segundo plano na própria requisição (memoryQueue), suficiente para o volume do site.
 * Nenhum desses recursos exige cartão de crédito.
 */
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: kvTagCache,
  queue: memoryQueue,
  enableCacheInterception: true,
});
