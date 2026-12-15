#!/usr/bin/env node
/**
 * Restaura um backup feito com `npm run db:backup` num banco Neon que já tem o
 * esquema (npm run db:apply). SUBSTITUI os dados atuais do destino.
 * Uso: NEON_DATABASE_URL=postgresql://... npm run db:restore -- backups/<pasta>
 */
import { execFileSync } from "node:child_process";
const dir = process.argv[2];
if (!dir) { console.error("Informe a pasta do backup."); process.exit(1); }
execFileSync(process.execPath, ["scripts/db/migrar-dados.mjs", "--from-json", dir, "--replace"], { stdio: "inherit" });
