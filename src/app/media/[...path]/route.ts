import { getObject, safeObjectName } from "@/lib/storage";

/**
 * Imagens públicas do site (bucket "media"). Os nomes são únicos (contêm um
 * código aleatório), então a resposta é imutável e fica no cache da borda da
 * Cloudflare: o banco só é consultado na primeira visita de cada região.
 */
const HEADERS = {
  "cache-control": "public, max-age=31536000, immutable",
  "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
};

type EdgeCache = { match(r: Request): Promise<Response | undefined>; put(r: Request, res: Response): Promise<void> };

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const name = (await ctx.params).path.map(decodeURIComponent).join("/");
  if (!safeObjectName(name)) return new Response("Não encontrado", { status: 404 });

  const edge = (globalThis as unknown as { caches?: { default?: EdgeCache } }).caches?.default;
  const key = new Request(new URL(req.url).toString(), { method: "GET" });
  const hit = await edge?.match(key);
  if (hit) return hit;

  const obj = await getObject("media", name).catch(() => undefined);
  if (obj === undefined) return new Response("Indisponível", { status: 503, headers: { "retry-after": "30" } });
  if (!obj) return new Response("Não encontrado", { status: 404, headers: { "cache-control": "public, max-age=60" } });
  if (!obj.mime.startsWith("image/")) return new Response("Não encontrado", { status: 404 });
  const res = new Response(obj.bytes as BodyInit, { headers: { ...HEADERS, "content-type": obj.mime, "content-length": String(obj.bytes.byteLength) } });
  if (edge) await edge.put(key, res.clone()).catch(() => undefined);
  return res;
}
