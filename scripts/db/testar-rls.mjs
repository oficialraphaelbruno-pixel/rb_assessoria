#!/usr/bin/env node
/**
 * Testes de permissão (RLS + GRANTs) pela Data API REAL do Neon, como o site faz.
 * Papéis: visitante (anon), usuário sem acesso (pending), editor e admin.
 * Não altera dados: só faz leituras e tentativas de escrita que DEVEM ser negadas
 * (ou atualizações que não mudam valores).
 *
 * Uso: DATA_API_URL=... DATA_API_JWT_PRIVATE_KEY='{...}' \
 *      RLS_EDITOR_ID=<uuid de um editor> RLS_ADMIN_ID=<uuid de um admin> node scripts/db/testar-rls.mjs
 */
const URL_ = (process.env.DATA_API_URL || "").replace(/\/$/, "");
const KEY = process.env.DATA_API_JWT_PRIVATE_KEY;
const AUD = process.env.DATA_API_JWT_AUDIENCE || "rb-assessoria";
if (!URL_ || !KEY) { console.error("Defina DATA_API_URL e DATA_API_JWT_PRIVATE_KEY"); process.exit(1); }

const jwk = JSON.parse(KEY);
const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
const b64 = (o) => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
async function token(role, sub) {
  const now = Math.floor(Date.now() / 1000);
  const d = `${b64({ alg: "ES256", typ: "JWT", kid: jwk.kid })}.${b64({ iss: "rb-assessoria-site", aud: AUD, role, iat: now, exp: now + 300, ...(sub ? { sub } : {}) })}`;
  return `${d}.${Buffer.from(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, Buffer.from(d))).toString("base64url")}`;
}
async function api(tok, method, path, body, prefer = "return=representation") {
  const headers = { "content-type": "application/json", prefer };
  if (tok) headers.authorization = `Bearer ${tok}`;
  const r = await fetch(URL_ + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* texto */ }
  return { status: r.status, json };
}

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); };
const rows = (r) => (Array.isArray(r.json) ? r.json.length : -1);
const denied = (r) => r.status === 401 || r.status === 403 || (r.status >= 400 && r.status < 500);
const zeroOrDenied = (r) => denied(r) || rows(r) === 0;

const PRIVATE = ["leads", "lead_activities", "crm_clients", "client_history", "projects", "fin_categories", "fin_transactions", "bank_statement_lines",
  "chat_settings", "knowledge_items", "chat_conversations", "chat_messages", "notifications", "integrations", "rate_limits", "audit_log",
  "content_revisions", "documents", "profiles", "v_fin_transactions", "v_ai_usage_monthly"];
const PUBLISHABLE = ["services", "plans", "faqs", "portfolio_clients", "testimonials"];
const SERVICE_ONLY_RPC = [["search_knowledge", { p_query: "preço", p_limit: 3 }], ["hit_rate_limit", { p_bucket: "x", p_limit: 1, p_window_seconds: 60 }],
  ["storage_read", { p_bucket: "documents", p_name: "x.pdf" }], ["storage_remove", { p_bucket: "media", p_names: ["x.png"] }],
  ["storage_write", { p_bucket: "media", p_name: "x/hack.png", p_mime: "image/png", p_data_b64: "AA==" }],
  ["auth_link_user", { p_neon_id: "hack", p_email: "oficial@example.com", p_email_verified: true }], ["request_ip_hash", {}]];

// 0) sem token
check("sem token → 401", (await api(null, "GET", "/faqs?select=id&limit=1")).status === 401);
const forged = (await token("service_role")).replace(/\.[^.]+$/, ".assinaturafalsa");
check("token com assinatura falsa → 401", (await api(forged, "GET", "/leads?select=id&limit=1")).status === 401);

async function asLimited(label, tok) {
  for (const t of PRIVATE) {
    if (label !== "anon" && t === "profiles") continue;
    const r = await api(tok, "GET", `/${t}?select=*&limit=5`);
    check(`${label} lê ${t}`, zeroOrDenied(r), `status ${r.status}, linhas ${rows(r)}`);
  }
  for (const t of PUBLISHABLE) {
    const r = await api(tok, "GET", `/${t}?select=id&status=neq.published`);
    check(`${label} não vê rascunhos de ${t}`, zeroOrDenied(r), `linhas ${rows(r)}`);
  }
  // Por projeto (igual ao Supabase): rascunhos de texto são legíveis por usuários
  // logados; visitantes não. A biblioteca de mídia é pública (as imagens já são).
  if (label === "anon") {
    const d = await api(tok, "GET", "/site_settings?select=draft&limit=1");
    check(`${label} não lê site_settings.draft`, denied(d), `status ${d.status}`);
  }
  const ins = await api(tok, "POST", "/leads", { name: "x", email: "x@x.com" });
  check(`${label} não insere lead direto`, denied(ins), `status ${ins.status}`);
  const up = await api(tok, "PATCH", "/site_settings?key=eq.hero", { label: "hack" });
  check(`${label} não altera site_settings`, zeroOrDenied(up), `status ${up.status}, linhas ${rows(up)}`);
  const esc = await api(tok, "PATCH", "/profiles?role=neq.zzz", { role: "admin" });
  check(`${label} não escala papel`, zeroOrDenied(esc), `status ${esc.status}, linhas ${rows(esc)}`);
  const sv = await api(tok, "PATCH", "/services?status=eq.published", { title: "hack" });
  check(`${label} não altera serviços`, zeroOrDenied(sv), `linhas ${rows(sv)}`);
  for (const [fn, args] of SERVICE_ONLY_RPC) {
    const r = await api(tok, "POST", `/rpc/${fn}`, args);
    check(`${label} não executa ${fn}()`, denied(r), `status ${r.status}`);
  }
  const st = await api(tok, "POST", "/rpc/is_staff", {});
  check(`${label}: is_staff() = false`, st.json === false, JSON.stringify(st.json));
}

await asLimited("anon", await token("anon"));
const nc = await api(await token("anon"), "POST", "/rpc/submit_lead", { p_name: "Teste", p_email: "t@t.com", p_phone: "", p_company: "", p_service: "", p_message: "", p_consent: false });
check("submit_lead sem consentimento é recusado", nc.status >= 400, `status ${nc.status}`);

const pendingId = crypto.randomUUID();
await asLimited("pendente", await token("authenticated", pendingId));

if (process.env.RLS_EDITOR_ID) {
  const ed = await token("authenticated", process.env.RLS_EDITOR_ID);
  for (const t of ["leads", "crm_clients", "fin_transactions", "bank_statement_lines", "chat_settings", "chat_conversations", "documents", "notifications"]) {
    const r = await api(ed, "GET", `/${t}?select=id&limit=5`);
    check(`editor não lê ${t}`, zeroOrDenied(r), `linhas ${rows(r)}`);
  }
  const faq = await api(ed, "GET", "/faqs?select=id,sort_order&limit=1");
  if (rows(faq) > 0) {
    const f = faq.json[0];
    const u = await api(ed, "PATCH", `/faqs?id=eq.${f.id}`, { sort_order: f.sort_order });
    check("editor pode editar FAQ (sem mudar valor)", rows(u) === 1, `status ${u.status}`);
  }
  const p = await api(ed, "PATCH", `/profiles?id=eq.${process.env.RLS_EDITOR_ID}`, { role: "admin" });
  check("editor não se promove a admin", zeroOrDenied(p), `linhas ${rows(p)}`);
  for (const [fn, args] of SERVICE_ONLY_RPC.slice(2)) {
    const r = await api(ed, "POST", `/rpc/${fn}`, args);
    check(`editor não executa ${fn}()`, denied(r), `status ${r.status}`);
  }
}

if (process.env.RLS_ADMIN_ID) {
  const ad = await token("authenticated", process.env.RLS_ADMIN_ID);
  const l = await api(ad, "GET", "/leads?select=id&limit=1", null, "count=exact");
  check("admin lê leads", l.status === 200 || l.status === 206, `status ${l.status}`);
  const pr = await api(ad, "GET", "/profiles?select=id");
  check("admin lê perfis da equipe", rows(pr) >= 1, `linhas ${rows(pr)}`);
  const st = await api(ad, "POST", "/rpc/is_admin", {});
  check("admin: is_admin() = true", st.json === true);
  const s = await api(ad, "POST", "/rpc/storage_read", { p_bucket: "documents", p_name: "x.pdf" });
  check("admin não chama storage_read direto (só o servidor)", denied(s), `status ${s.status}`);
}

const svc = await token("service_role");
const sl = await api(svc, "GET", "/leads?select=id&limit=1");
check("service_role (servidor) lê leads", sl.status === 200);

const fails = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok ? "" : `  (${r.detail})`}`);
console.log(`\n${results.length - fails.length}/${results.length} PASS`);
process.exit(fails.length ? 1 : 0);
