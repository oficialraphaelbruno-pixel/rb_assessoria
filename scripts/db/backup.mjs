#!/usr/bin/env node
/**
 * Backup lógico do Neon em JSON (uma pasta por data), incluindo usuários
 * (rb_auth.users) e arquivos (storage.objects, em base64).
 * Restaurar: npm run db:restore -- <pasta>
 * Uso: NEON_DATABASE_URL=postgresql://... npm run db:backup [-- pasta-destino]
 *
 * Complementa (não substitui) a restauração nativa do Neon: no plano Free é
 * possível voltar o banco a qualquer ponto das últimas 6 horas e criar branches.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { neon, neonConfig } from "@neondatabase/serverless";

neonConfig.fetchEndpoint = (host) => `https://${host.replace("-pooler.", ".")}/sql`;
if (!process.env.NEON_DATABASE_URL) { console.error("Defina NEON_DATABASE_URL"); process.exit(1); }
const sql = neon(process.env.NEON_DATABASE_URL);
const dir = process.argv[2] || join("backups", new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-"));
mkdirSync(dir, { recursive: true });

const tables = (await sql.query(`select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by 1`)).map((r) => r.relname);
const summary = {};
for (const t of tables) {
  const rows = await sql.query(`select * from public."${t}"`);
  writeFileSync(join(dir, `${t}.json`), JSON.stringify(rows));
  summary[t] = rows.length;
}
const users = await sql.query(`select * from rb_auth.users`);
writeFileSync(join(dir, "rb_auth_users.json"), JSON.stringify(users));
const objs = await sql.query(`select id, bucket_id, name, owner, metadata, encode(data, 'base64') as data_b64, created_at, updated_at from storage.objects`);
writeFileSync(join(dir, "storage_objects.json"), JSON.stringify(objs));
writeFileSync(join(dir, "_resumo.json"), JSON.stringify({ criado_em: new Date().toISOString(), tabelas: summary, usuarios: users.length, arquivos: objs.length }, null, 2));
console.log(`Backup salvo em ${dir}: ${tables.length} tabelas, ${users.length} usuário(s), ${objs.length} arquivo(s).`);
console.log("ATENÇÃO: contém dados pessoais (LGPD). Guarde em local privado e criptografado; não suba para o Git.");
