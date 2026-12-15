// Ponto de entrada do Worker: o site Next.js (OpenNext) + a rotina diária (Cron Trigger).
// @ts-expect-error gerado no build por `opennextjs-cloudflare build`
import { default as handler } from "./.open-next/worker.js";

interface Env { CRON_SECRET?: string; NEXT_PUBLIC_SITE_URL?: string; WORKER_SELF_REFERENCE: { fetch: typeof fetch } }

export default {
  fetch: handler.fetch,
  async scheduled(_event: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    const base = env.NEXT_PUBLIC_SITE_URL || "https://localhost";
    ctx.waitUntil(
      env.WORKER_SELF_REFERENCE.fetch(new Request(`${base}/api/cron/daily`, {
        headers: { authorization: `Bearer ${env.CRON_SECRET ?? ""}` },
      })),
    );
  },
};


// Durable Object do controle de revalidação (exigido pelo wrangler.jsonc).
// @ts-expect-error gerado no build
export { DOShardedTagCache } from "./.open-next/worker.js";
