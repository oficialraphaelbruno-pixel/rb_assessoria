#!/usr/bin/env node
/**
 * Migração de DADOS Supabase → Neon (o esquema já deve estar aplicado com
 * scripts/db/aplicar-esquema.sh). Só LÊ do Supabase; nada é apagado lá.
 *
 * Origem (uma das duas):
 *   --from-supabase  usa SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (API REST, Auth Admin e Storage)
 *   --from-json DIR  usa arquivos DIR/<tabela>.json (exportados antes), sem arquivos de mídia
 * Destino: NEON_DATABASE_URL (dono do banco; a senha nunca é impressa).
 *
 * O que faz:
 *  1. desativa gatilhos das tabelas de destino durante a carga (mantém updated_at,
 *     audiência e perfis exatamente como estão na origem);
 *  2. esvazia as tabelas de destino (--replace) e importa todas as linhas, com os
 *     MESMOS ids, na ordem das chaves estrangeiras;
 *  3. usuários: copia id + e-mail para rb_auth.users (senhas NÃO são migráveis:
 *     o Neon Auth usa outro algoritmo; cada pessoa define a senha pelo
 *     "Esqueci minha senha" ou o admin cria a conta no Neon Auth);
 *  4. arquivos dos buckets media/documents → storage.objects (driver "db");
 *  5. troca URLs públicas do Supabase Storage por /media/...;
 *  6. ajusta sequências e confere a contagem de linhas de cada tabela.
 *
 * Uso:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... NEON_DATABASE_URL=... \
 *     node scripts/db/migrar-dados.mjs --from-supabase --replace
 */
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { neon, neonConfig } from "@neondatabase/serverless";

neonConfig.fetchEndpoint = (host) => `https://${host.replace("-pooler.", ".")}/sql`;

const args = process.argv.slice(2);
const fromSupabase = args.includes("--from-supabase");
const jsonDir = args.includes("--from-json") ? args[args.indexOf("--from-json") + 1] : null;
const replace = args.includes("--replace");
const skipFiles = args.includes("--sem-arquivos");
if (!fromSupabase && !jsonDir) { console.error("Informe --from-supabase ou --from-json DIR"); process.exit(1); }
if (!process.env.NEON_DATABASE_URL) { console.error("Defina NEON_DATABASE_URL"); process.exit(1); }

const sql = neon(process.env.NEON_DATABASE_URL);
const SB_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (fromSupabase && (!SB_URL || !SB_KEY)) { console.error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }
// Chaves novas (sb_secret_...) vão só no header apikey; a legada (JWT eyJ...) também em Authorization.
const sbHeaders = SB_KEY.startsWith("eyJ") ? { apikey: SB_KEY, authorization: `Bearer ${SB_KEY}` } : { apikey: SB_KEY };

const log = (...a) => console.log(...a);

/* ---------------- origem ---------------- */
async function sourceRows(table) {
  if (jsonDir) {
    const f = join(jsonDir, `${table}.json`);
    return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
  }
  const out = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const res = await fetch(`${SB_URL}/rest/v1/${table}?select=*`, {
      headers: { ...sbHeaders, range: `${from}-${from + page - 1}`, "range-unit": "items", accept: "application/json" },
    });
    if (!res.ok) throw new Error(`Leitura de ${table} falhou: ${res.status} ${(await res.text()).slice(0, 200)}`);
    const rows = await res.json();
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
}

async function sourceUsers() {
  if (jsonDir) {
    const f = existsSync(join(jsonDir, "rb_auth_users.json")) ? join(jsonDir, "rb_auth_users.json") : join(jsonDir, "auth_users.json");
    return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
  }
  const out = [];
  for (let p = 1; ; p++) {
    const res = await fetch(`${SB_URL}/auth/v1/admin/users?page=${p}&per_page=200`, { headers: sbHeaders });
    if (!res.ok) throw new Error(`Leitura de usuários falhou: ${res.status}`);
    const { users } = await res.json();
    out.push(...users.map((u) => ({ id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at })));
    if (users.length < 200) break;
  }
  return out;
}

async function listFiles(bucket, prefix = "") {
  const res = await fetch(`${SB_URL}/storage/v1/object/list/${bucket}`, {
    method: "POST", headers: { ...sbHeaders, "content-type": "application/json" },
    body: JSON.stringify({ prefix, limit: 1000, offset: 0 }),
  });
  if (!res.ok) return [];
  const items = await res.json();
  const files = [];
  for (const it of items) {
    const path = prefix ? `${prefix}/${it.name}` : it.name;
    if (it.id) files.push({ name: path, mime: it.metadata?.mimetype || "application/octet-stream" });
    else files.push(...(await listFiles(bucket, path)));
  }
  return files;
}

/* ---------------- destino ---------------- */
async function q(text, params = []) { return sql.query(text, params); }

async function tableOrder() {
  const tables = (await q(`select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by 1`)).map((r) => r.relname);
  const deps = await q(`select cl.relname as t, rf.relname as ref from pg_constraint co
    join pg_class cl on cl.oid=co.conrelid join pg_namespace n on n.oid=cl.relnamespace
    join pg_class rf on rf.oid=co.confrelid join pg_namespace nr on nr.oid=rf.relnamespace
    where co.contype='f' and n.nspname='public' and nr.nspname='public' and cl.relname<>rf.relname`);
  const order = [];
  const seen = new Set();
  const visit = (t, stack = new Set()) => {
    if (seen.has(t) || stack.has(t)) return;
    stack.add(t);
    deps.filter((d) => d.t === t).forEach((d) => visit(d.ref, stack));
    seen.add(t); order.push(t);
  };
  tables.forEach((t) => visit(t));
  return order;
}

async function insertableColumns(schema, table) {
  return (await q(`select column_name from information_schema.columns where table_schema=$1 and table_name=$2 and is_generated='NEVER' order by ordinal_position`, [schema, table])).map((r) => r.column_name);
}

async function load(schema, table, rows, onConflict = "") {
  if (!rows.length) return 0;
  const cols = await insertableColumns(schema, table);
  const present = cols.filter((c) => c in rows[0] || rows.some((r) => c in r));
  const list = present.map((c) => `"${c}"`).join(", ");
  const batch = 200;
  for (let i = 0; i < rows.length; i += batch) {
    const chunk = rows.slice(i, i + batch).map((r) => Object.fromEntries(present.map((c) => [c, r[c] ?? null])));
    await q(`insert into "${schema}"."${table}" (${list}) overriding system value
             select ${list} from json_populate_recordset(null::"${schema}"."${table}", $1::json) ${onConflict}`, [JSON.stringify(chunk)]);
  }
  return rows.length;
}

/* ---------------- execução ---------------- */
const order = await tableOrder();
log(`Tabelas (${order.length}): ${order.join(", ")}`);

const counts = {};
for (const t of order) counts[t] = (await sourceRows(t));
const users = await sourceUsers();
log(`Origem lida: ${users.length} usuário(s); ${Object.entries(counts).map(([t, r]) => `${t}=${r.length}`).join(" ")}`);

const existing = (await q(`select count(*)::int n from public.leads`))[0].n;
if (existing > 0 && !replace) { console.error(`O destino já tem dados (leads=${existing}). Use --replace para substituir.`); process.exit(1); }

for (const t of order) await q(`alter table public."${t}" disable trigger user`);
await q(`alter table rb_auth.users disable trigger user`);
try {
  if (replace) {
    await q(`truncate ${order.map((t) => `public."${t}"`).join(", ")} cascade`);
    await q(`delete from storage.objects`);
    await q(`delete from rb_auth.users where neon_auth_id is null`);
  }
  log(`rb_auth.users: ${await load("rb_auth", "users", users.map((u) => ({ ...u, email: u.email?.toLowerCase() ?? null })), "on conflict (id) do update set email = excluded.email")}`);
  for (const t of order) log(`${t}: ${await load("public", t, counts[t])}`);
} finally {
  for (const t of order) await q(`alter table public."${t}" enable trigger user`);
  await q(`alter table rb_auth.users enable trigger user`);
}

// Arquivos (Storage → storage.objects)
if (fromSupabase && !skipFiles) {
  for (const bucket of ["media", "documents"]) {
    const files = await listFiles(bucket);
    let ok = 0;
    for (const f of files) {
      const res = await fetch(`${SB_URL}/storage/v1/object/${bucket}/${f.name.split("/").map(encodeURIComponent).join("/")}`, { headers: sbHeaders });
      if (!res.ok) { log(`  ! ${bucket}/${f.name}: ${res.status}`); continue; }
      const bytes = Buffer.from(await res.arrayBuffer());
      await q(`insert into storage.objects (bucket_id, name, metadata, data) values ($1, $2, $3::jsonb, decode($4, 'base64'))
               on conflict (bucket_id, name) do update set data = excluded.data, metadata = excluded.metadata, updated_at = now()`,
        [bucket, f.name, JSON.stringify({ mimetype: f.mime, size: bytes.length }), bytes.toString("base64")]);
      ok++;
    }
    log(`arquivos ${bucket}: ${ok}/${files.length}`);
  }
}

// Arquivos de um backup (--from-json): storage_objects.json com conteúdo em base64
if (jsonDir && existsSync(join(jsonDir, "storage_objects.json"))) {
  const objs = JSON.parse(readFileSync(join(jsonDir, "storage_objects.json"), "utf8"));
  for (const o of objs) {
    await q(`insert into storage.objects (id, bucket_id, name, owner, metadata, data, created_at, updated_at)
             values ($1, $2, $3, $4, $5::jsonb, decode($6, 'base64'), $7, $8)
             on conflict (bucket_id, name) do update set data = excluded.data, metadata = excluded.metadata, updated_at = excluded.updated_at`,
      [o.id, o.bucket_id, o.name, o.owner, JSON.stringify(o.metadata ?? {}), o.data_b64, o.created_at, o.updated_at]);
  }
  log(`arquivos restaurados do backup: ${objs.length}`);
}

// URLs públicas do Supabase Storage → /media/... (texto e JSON de todas as tabelas)
const prefixRe = "https://[a-z0-9]+\\.supabase\\.co/storage/v1/object/public/media/";
const textCols = await q(`select table_name, column_name, data_type from information_schema.columns
  where table_schema='public' and data_type in ('text','jsonb','character varying') and is_generated='NEVER'
  and table_name in (select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r')`);
let rewrites = 0;
for (const c of textCols) {
  const expr = c.data_type === "jsonb"
    ? `regexp_replace("${c.column_name}"::text, '${prefixRe}', '/media/', 'g')::jsonb`
    : `regexp_replace("${c.column_name}", '${prefixRe}', '/media/', 'g')`;
  const r = await q(`with u as (update public."${c.table_name}" set "${c.column_name}" = ${expr}
    where "${c.column_name}"::text ~ '${prefixRe}' returning 1) select count(*)::int n from u`);
  rewrites += r[0].n;
}
log(`URLs de mídia reescritas: ${rewrites}`);

// Sequências (colunas serial/identity)
await q(`do $$ declare r record; begin
  for r in select s.relname seq, t.relname tbl, a.attname col from pg_class s
    join pg_depend d on d.objid=s.oid join pg_class t on t.oid=d.refobjid
    join pg_attribute a on a.attrelid=t.oid and a.attnum=d.refobjsubid
    join pg_namespace n on n.oid=t.relnamespace where s.relkind='S' and n.nspname='public' loop
    execute format('select setval(%L, coalesce((select max(%I) from public.%I), 0) + 1, false)', 'public.'||r.seq, r.col, r.tbl);
  end loop; end $$`);

// Conferência
let bad = 0;
for (const t of order) {
  const n = (await q(`select count(*)::int n from public."${t}"`))[0].n;
  if (n !== counts[t].length) { bad++; log(`  DIVERGÊNCIA ${t}: origem ${counts[t].length} × destino ${n}`); }
}
const nu = (await q(`select count(*)::int n from rb_auth.users`))[0].n;
log(bad ? `Concluído com ${bad} divergência(s).` : `Conferência OK: todas as ${order.length} tabelas com a mesma contagem; ${nu} usuário(s).`);
process.exit(bad ? 2 : 0);
