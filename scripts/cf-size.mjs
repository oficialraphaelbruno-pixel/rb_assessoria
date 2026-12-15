#!/usr/bin/env node
// Confere se o Worker cabe no plano gratuito (3 MiB comprimido). Usa o dry-run do wrangler.
import { execSync } from "node:child_process";
const out = execSync("npx wrangler deploy --dry-run --outdir .wrangler/size", { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const m = /gzip:\s*([\d.]+)\s*KiB/.exec(out);
if (!m) { console.error(out); process.exit(1); }
const kib = Number(m[1]);
const limit = 3072;
console.log(`Worker: ${kib.toFixed(0)} KiB gzip de ${limit} KiB (${Math.round((kib / limit) * 100)}% do limite do plano Free).`);
if (kib > limit * 0.95) { console.error("Acima de 95% do limite do plano Free."); process.exit(1); }
