#!/usr/bin/env node
/**
 * Cria o esquema completo num banco Neon VAZIO (branch nova), na ordem certa:
 * camada de compatibilidade → migrations do Supabase (adaptadas na hora) → extras do Neon.
 * Pré-requisito: Data API provisionada na branch (cria o schema auth/pg_session_jwt).
 * Uso: NEON_DATABASE_URL=postgresql://... npm run db:apply
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";

// Seeds (dados de exemplo) ficam de fora: os dados vêm da migração/backup.
const SKIP = new Set(["20261121000002_seed.sql", "20261124000006_content_v2.sql"]);
const migrations = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql") && !SKIP.has(f)).sort().map((f) => `supabase/migrations/${f}`);
const files = ["neon/00_compat_supabase.sql", ...migrations, "neon/99_neon_extras.sql"];
execFileSync(process.execPath, ["scripts/db/aplicar-sql.mjs", ...files], { stdio: "inherit" });
