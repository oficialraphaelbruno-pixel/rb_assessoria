#!/usr/bin/env node
/**
 * Configuração inicial na Cloudflare (uma vez, no seu computador):
 *   1. npx wrangler login
 *   2. copie .env.example para .env.cloudflare e preencha os valores
 *   3. npm run cf:setup
 * O que faz (tudo no plano gratuito, sem cartão):
 *   - cria o KV (cache de páginas) e o D1 (controle de revalidação) e grava os IDs no wrangler.jsonc;
 *   - gera a chave de assinatura da Data API se DATA_API_JWT_PRIVATE_KEY estiver vazia;
 *   - envia os segredos para o Worker (wrangler secret bulk) — nada vai para o Git.
 * Não publica o site: o deploy é feito pelo GitHub Actions ou por `npx wrangler deploy`.
 */
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";

const run = (cmd) => execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
const ENV_FILE = ".env.cloudflare";
if (!existsSync(ENV_FILE)) { console.error(`Crie ${ENV_FILE} a partir do .env.example.`); process.exit(1); }

const env = Object.fromEntries(readFileSync(ENV_FILE, "utf8").split(/\r?\n/)
  .filter((l) => l.trim() && !l.trim().startsWith("#") && l.includes("="))
  .map((l) => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^'(.*)'$/, "$1").replace(/^"(.*)"$/, "$1")]; }));

let cfg = readFileSync("wrangler.jsonc", "utf8");
if (cfg.includes("<KV_NAMESPACE_ID>")) {
  const out = run("npx wrangler kv namespace create NEXT_INC_CACHE_KV");
  const id = /"?id"?\s*[:=]\s*"([0-9a-f]{32})"/.exec(out)?.[1];
  if (!id) { console.error(out); process.exit(1); }
  cfg = cfg.replace("<KV_NAMESPACE_ID>", id);
  console.log(`KV criado: ${id}`);
}
if (cfg.includes("<D1_DATABASE_ID>")) {
  const out = run("npx wrangler d1 create rb-assessoria-tag-cache");
  const id = /"?database_id"?\s*[:=]\s*"([0-9a-f-]{36})"/.exec(out)?.[1];
  if (!id) { console.error(out); process.exit(1); }
  cfg = cfg.replace("<D1_DATABASE_ID>", id);
  console.log(`D1 criado: ${id}`);
}
if (env.NEXT_PUBLIC_SITE_URL) cfg = cfg.replace(/"NEXT_PUBLIC_SITE_URL":\s*"[^"]*"/, `"NEXT_PUBLIC_SITE_URL": "${env.NEXT_PUBLIC_SITE_URL}"`);
writeFileSync("wrangler.jsonc", cfg);

if (!env.DATA_API_JWT_PRIVATE_KEY) {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", kp.privateKey);
  env.DATA_API_JWT_PRIVATE_KEY = JSON.stringify({ ...jwk, kid: `rb-${Date.now().toString(36)}`, alg: "ES256", use: "sig" });
  writeFileSync(ENV_FILE, readFileSync(ENV_FILE, "utf8").replace(/^DATA_API_JWT_PRIVATE_KEY=.*$/m, `DATA_API_JWT_PRIVATE_KEY='${env.DATA_API_JWT_PRIVATE_KEY}'`));
  console.log("Chave de assinatura da Data API gerada e salva em .env.cloudflare (guarde com segurança).");
}

const SECRET_NAMES = ["DATA_API_URL", "DATA_API_JWT_PRIVATE_KEY", "DATA_API_JWT_AUDIENCE", "NEON_AUTH_URL", "SESSION_SECRET",
  "IP_HASH_SALT", "CRON_SECRET", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "RESEND_API_KEY", "RESEND_SEGMENT_ID",
  "NOTIFY_EMAIL_TO", "NOTIFY_EMAIL_FROM", "LEADS_WEBHOOK_TOKEN", "META_AD_ACCOUNT_ID", "META_ADS_ACCESS_TOKEN", "META_GRAPH_VERSION"];
const secrets = Object.fromEntries(SECRET_NAMES.filter((k) => env[k]).map((k) => [k, env[k]]));
for (const k of ["DATA_API_URL", "DATA_API_JWT_PRIVATE_KEY", "NEON_AUTH_URL", "SESSION_SECRET", "IP_HASH_SALT", "CRON_SECRET"]) {
  if (!secrets[k]) { console.error(`Falta ${k} em ${ENV_FILE}.`); process.exit(1); }
}
if (secrets.SESSION_SECRET.length < 32) { console.error("SESSION_SECRET precisa de 32+ caracteres."); process.exit(1); }
const tmp = ".wrangler-secrets.tmp.json";
writeFileSync(tmp, JSON.stringify(secrets), { mode: 0o600 });
try { run(`npx wrangler secret bulk ${tmp}`); } finally { unlinkSync(tmp); }
console.log(`${Object.keys(secrets).length} segredos enviados ao Worker.`);
console.log("Próximo passo: publicar (GitHub Actions) e apontar a Data API do Neon para https://<seu-worker>/.well-known/jwks.json");
