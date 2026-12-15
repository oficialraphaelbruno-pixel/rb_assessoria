import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

/**
 * Cache no plano gratuito da Cloudflare:
 * - páginas e consultas em cache ficam no KV (gratuito: 100 mil leituras e 1 mil gravações/dia);
 * - revalidateTag("content") do painel usa o D1 (gratuito: 5 milhões de leituras/dia);
 * - regeneração em segundo plano na própria requisição (memoryQueue), suficiente para o volume do site.
 * Nenhum desses recursos exige cartão de crédito.
 */
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: d1NextTagCache,
  queue: memoryQueue,
  enableCacheInterception: true,
});
