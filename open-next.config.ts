import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import doShardedTagCache from "@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

/**
 * Cache no plano gratuito da Cloudflare:
 * - páginas e consultas em cache ficam no KV (gratuito: 100 mil leituras e 1 mil gravações/dia);
 * - revalidateTag("content") do painel usa um Durable Object (SQLite, gratuito: 100 mil requisições/dia),
 *   com cache regional de 60 s para economizar chamadas;
 * - regeneração em segundo plano na própria requisição (memoryQueue), suficiente para o volume do site.
 * Nenhum desses recursos exige cartão de crédito.
 */
export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
  tagCache: doShardedTagCache({ baseShardSize: 2, regionalCache: true, regionalCacheTtlSec: 60 }),
  queue: memoryQueue,
  enableCacheInterception: true,
});
