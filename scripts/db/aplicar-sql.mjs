#!/usr/bin/env node
/**
 * Aplica arquivos .sql no Neon pela API HTTP (porta 443), cada arquivo em UMA
 * transação (tudo ou nada). Uso:
 *   NEON_DATABASE_URL=postgresql://... node scripts/db/aplicar-sql.mjs arquivo1.sql [arquivo2.sql ...]
 * Não imprime a URL nem a senha.
 */
import { readFileSync } from "node:fs";
import { neon, neonConfig } from "@neondatabase/serverless";

// Usa o próprio host do endpoint (ep-...) para o SQL via HTTP.
neonConfig.fetchEndpoint = (host) => `https://${host}/sql`;
import { splitSql } from "./sql-split.mjs";

/** Ajusta as migrations do Supabase ao Neon (schema auth é da plataforma). */
export function neonCompat(text) {
  return text.replace(/\bauth\.users\b/g, "rb_auth.users").replace(/\bauth\.uid\(\)/g, "rb_auth.uid()");
}

const url = process.env.NEON_DATABASE_URL;
if (!url) { console.error("Defina NEON_DATABASE_URL."); process.exit(1); }
const sql = neon(url, { fullResults: false });
for (const file of process.argv.slice(2)) {
  const stmts = splitSql(neonCompat(readFileSync(file, "utf8")));
  process.stdout.write(`${file}: ${stmts.length} comandos... `);
  try {
    await sql.transaction(stmts.map((s) => sql.query(s)));
    console.log("ok");
  } catch (e) {
    console.log("ERRO");
    console.error(String(e?.message ?? e).slice(0, 500));
    process.exit(1);
  }
}
