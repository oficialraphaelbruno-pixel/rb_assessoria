/**
 * Controle de revalidação (revalidateTag/revalidatePath) guardado no KV da
 * Cloudflare — mesma lógica do cache oficial em D1 do OpenNext, mas usando o KV
 * que já existe (gratuito: 100 mil leituras e 1 mil gravações/dia), sem exigir
 * permissão de D1 nem Durable Objects. Gravações só ocorrem ao publicar no painel.
 * Consistência do KV: a atualização pode levar até ~60 s para aparecer em todas as regiões.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { NextModeTagCache, NextModeTagCacheWriteInput } from "@opennextjs/aws/types/overrides.js";

interface TagValue { revalidatedAt: number; stale: number | null; expire: number | null }
interface KVLike { get(key: string, type: "json"): Promise<unknown>; put(key: string, value: string): Promise<void> }

function kv(): KVLike | null {
  return ((getCloudflareContext().env as unknown as { NEXT_INC_CACHE_KV?: KVLike }).NEXT_INC_CACHE_KV) ?? null;
}
const buildId = () => process.env.NEXT_BUILD_ID ?? "build";
const key = (tag: string) => `__tags/${buildId()}/${tag}`;

async function resolve(tags: string[]): Promise<TagValue[]> {
  const store = kv();
  if (!store || !tags.length) return [];
  const values = await Promise.all(tags.map((t) => store.get(key(t), "json").catch(() => null)));
  return values.filter((v): v is TagValue => !!v && typeof (v as TagValue).revalidatedAt === "number");
}

const kvTagCache: NextModeTagCache = {
  name: "rb-kv-tag-cache",
  mode: "nextMode",
  async getLastRevalidated(tags) {
    const v = await resolve(tags);
    return v.length ? Math.max(...v.map((x) => x.revalidatedAt)) : 0;
  },
  async hasBeenRevalidated(tags, lastModified) {
    const now = Date.now();
    return (await resolve(tags)).some(({ revalidatedAt, expire }) =>
      expire != null ? expire <= now && expire > (lastModified ?? 0) : revalidatedAt > (lastModified ?? now));
  },
  async isStale(tags, lastModified) {
    const now = Date.now();
    const lm = lastModified ?? now;
    return (await resolve(tags)).some(({ revalidatedAt, stale, expire }) =>
      stale != null && revalidatedAt > lm && lm <= stale && (expire == null || expire > now));
  },
  async writeTags(tags: NextModeTagCacheWriteInput[]) {
    const store = kv();
    if (!store || !tags.length) return;
    const now = Date.now();
    await Promise.all(tags.map((t) => {
      const tag = typeof t === "string" ? t : t.tag;
      const stale = typeof t === "string" ? now : (t.stale ?? now);
      const expire = typeof t === "string" ? null : (t.expire ?? null);
      return store.put(key(tag), JSON.stringify({ revalidatedAt: stale, stale, expire } satisfies TagValue));
    }));
  },
};

export default kvTagCache;
