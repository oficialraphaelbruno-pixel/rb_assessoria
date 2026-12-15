# Migração Vercel + Supabase → Cloudflare Workers + Neon

Branch: `migration/cloudflare-neon` · Situação: **pronta para teste em ambiente separado; nada foi publicado em produção.**
Vercel e Supabase continuam intactos e servindo o site atual (`rb-assessoria.vercel.app`).

---

## 1. Relatório de compatibilidade (auditoria)

| Item | Antes | Depois | Compatibilidade |
|---|---|---|---|
| Framework | Next.js 15.5 (App Router, server actions, middleware, ISR por tag) | O mesmo, rodando no Workers via **OpenNext** (`@opennextjs/cloudflare` 1.21) | Total. Sem mudança de rotas, layout, textos ou SEO |
| Hospedagem | Vercel Hobby + Vercel Cron | Cloudflare Workers Free + Cron Trigger (`worker.ts`) | Total |
| Cache de páginas | Data Cache da Vercel (`revalidateTag("content")`) | KV (páginas, consultas e tags de revalidação — `cloudflare/kv-tag-cache.ts`), gratuito | Total; o painel continua atualizando o site sem novo deploy (até ~60 s para propagar) |
| Banco | Supabase Postgres 17 | Neon Postgres 18 (São Paulo) | Total: mesmas 26 tabelas, 317 colunas, 48 índices, 34 políticas RLS, 12 triggers, 2 views (assinaturas idênticas conferidas) |
| Acesso ao banco | supabase-js (PostgREST) com chave anon/service | **Neon Data API** (PostgREST) com tokens ES256 assinados pelo servidor (`anon`, `authenticated`, `service_role`) | As 221 consultas `.from()/.rpc()` do código ficaram iguais |
| RLS | `auth.uid()` do Supabase | `rb_auth.uid()` (lê o `sub` do token validado pela Data API) | Políticas reaplicadas sem edição (troca automática no script) |
| Autenticação | Supabase Auth (senha + link de recuperação) | **Neon Auth** (Better Auth gerenciado) via REST + cookie de sessão assinado | Parcial: **senhas não migram** (algoritmos diferentes) → redefinição de senha |
| Usuários ↔ registros | `auth.users.id` | `rb_auth.users.id` com **os mesmos uuids** + vínculo `neon_auth_id` | Total: perfis, auditoria, `created_by` etc. preservados |
| Arquivos | Supabase Storage (`media` público, `documents` privado) | Driver `db` (Postgres do Neon, custo zero) ou `r2` (Cloudflare R2, opcional) | Total; URLs públicas viram `/media/...` (reescritas na migração) |
| Uploads | navegador → Supabase Storage | navegador → `/api/admin/upload` (servidor valida papel, tipo e tamanho) | Total |
| Imagens `next/image` | Otimizador da Vercel | `unoptimized` (o painel já envia WebP ≤ 2000 px) + cache de borda | Equivalente, sem custo |
| APIs/webhooks | `/api/contact`, `/api/chat*`, `/api/webhooks/leads`, `/api/cron/daily`, `/api/preview/*` | Mesmas rotas e contratos | Total (ManyChat/WhatsApp: só muda o domínio se o domínio mudar) |
| Integrações | OpenAI/Anthropic SDK, Resend, Meta | OpenAI/Anthropic por HTTP direto (mesmo comportamento), Resend e Meta iguais | Total |

## 2. Arquitetura final

```
Visitante ──HTTPS──► Cloudflare (borda, cache de páginas e imagens)
                        │
                        ▼
                Worker "rb-assessoria" (Next.js via OpenNext)
                 ├─ KV  (cache de páginas)      ├─ D1 (tags de revalidação)
                 ├─ Cron 08:00 BRT → /api/cron/daily
                 ├─ /.well-known/jwks.json  (chave PÚBLICA dos tokens)
                 │
                 ├── tokens ES256 (5 min) ──► Neon Data API ──► Postgres (RLS)
                 └── REST servidor-servidor ─► Neon Auth (login/senha)
```

- O navegador **nunca** fala com o banco nem com o Neon Auth (CSP `connect-src 'self'`).
- Nenhuma senha de banco fica no Worker: só a chave privada que assina tokens curtos.
- Requisição sem token ou com assinatura falsa → 401 na Data API.

## 3. Arquivos modificados (principais)

| Área | Arquivos |
|---|---|
| Cloudflare | `wrangler.jsonc`, `open-next.config.ts`, `worker.ts`, `scripts/cf-setup.mjs`, `scripts/cf-size.mjs`, `.github/workflows/deploy-cloudflare.yml`, `.github/workflows/ci.yml`, `vercel.json` (desliga deploy automático da Vercel após o merge) |
| Banco | `neon/00_compat_supabase.sql`, `neon/99_neon_extras.sql`, `scripts/db/*` (aplicar esquema, migrar dados, backup, restaurar, testar RLS) |
| Acesso a dados | `src/lib/db/{jwt,client,server,public,admin}.ts` (substituem `src/lib/supabase/*`), `src/app/api/jwks/route.ts` |
| Login | `src/lib/neon-auth.ts`, `src/lib/session.ts`, `src/lib/auth-refresh.ts`, `src/lib/auth-actions.ts`, `src/lib/auth.ts`, `src/middleware.ts`, `src/app/admin/login/login-form.tsx`, `src/app/admin/redefinir-senha/page.tsx`, `src/app/admin/auth/*` |
| Arquivos | `src/lib/storage.ts`, `src/app/media/[...path]/route.ts`, `src/app/api/admin/upload/route.ts`, `src/app/admin/(panel)/documentos/baixar/[id]/route.ts`, `src/components/admin/{upload.ts,documents.tsx,media-picker.tsx}`, `src/lib/admin/{media,system}-actions.ts` |
| Tamanho do Worker | `src/lib/xlsx-writer.ts` (substitui exceljs), `src/lib/ai/providers.ts` (HTTP direto) |
| Outros | `next.config.ts` (CSP/imagens/JWKS), `src/lib/security.ts` (`cf-connecting-ip`), `src/lib/env.ts`, `.env.example`, ~40 páginas só com o import trocado (`@/lib/supabase/*` → `@/lib/db/*`) |

## 4. Dependências substituídas

| Removida | Substituta | Motivo |
|---|---|---|
| `@supabase/supabase-js`, `@supabase/ssr` | `@supabase/postgrest-js` (mesma API de consultas) | Data API do Neon é compatível com PostgREST |
| `exceljs` (~2 MB no Worker) | `src/lib/xlsx-writer.ts` + `fflate` | Limite de 3 MB do Worker gratuito |
| `openai`, `@anthropic-ai/sdk` (~1,5 MB) | `fetch` direto (timeout 25 s, 1 nova tentativa) | Idem |
| — | `@opennextjs/cloudflare`, `wrangler` (dev), `@neondatabase/serverless` (só scripts) | Deploy e migração |

O SDK oficial do Neon Auth (`@neon/auth`) exige Next.js 16; para não atualizar o framework, o login usa os mesmos endpoints REST.

**Resultado:** Worker com **1,83 MB comprimido (60% do limite de 3 MB)**, antes 3,25 MB.

## 5. Procedimento de implantação

### Ambiente de teste (já criado)
- Neon: projeto **RB Assessoria**, branch **`teste-migracao`** (separada da branch `production`), com Data API e Neon Auth.
- Esquema aplicado e conferido; RLS testado pela API real.

### Produção (15/12/2026)
- A branch testada foi **promovida**: `production` (padrão do projeto) = antiga `teste-migracao`; a branch vazia original virou `vazio-original` (pode ser apagada).
- Dados recopiados do Supabase (26/26 tabelas conferidas), usuários de teste removidos, `localhost` desligado no Neon Auth.
- Chaves de produção novas no Worker (assinatura, sessão, salt, cron, webhook); chave nova do Resend.
- Chave **pública** da Data API em `neon/jwks.json` (GitHub). Ao fazer o merge na `main`, trocar a URL do JWKS no Neon para o caminho da `main` antes de apagar a branch `migration/cloudflare-neon`.

### Para publicar (após sua aprovação)
1. **Neon — branch production** (eu faço pelo conector):
   - provisionar Data API (provedor externo, audiência `rb-assessoria`) e Neon Auth;
   - `npm run db:apply`; limitar compute a 0,25 CU; desativar cadastro público no Neon Auth; ativar "revogar sessões ao redefinir senha";
   - criar no Neon Auth o usuário `oficial.raphaelbruno@gmail.com` e vinculá-lo ao id antigo (perfil admin preservado).
2. **Cloudflare** — feito no teste: Worker `rb-assessoria`, KV criado, segredos do Worker gravados (`wrangler secret bulk`). Na virada, troco os segredos do Worker pelos de produção (nova chave de assinatura, URL da branch production, novo SESSION_SECRET).
3. **GitHub**: só o segredo `CLOUDFLARE_API_TOKEN` (já cadastrado). O build não usa o banco; após cada deploy o workflow atualiza o conteúdo com um token de uso único (`/api/revalidar`).
4. **Versão de teste**: publicada a cada push na branch `migration/cloudflare-neon`.
5. Apontar a Data API (branch production) para `https://<worker>/.well-known/jwks.json`.
6. **Janela de virada (~15 min, sem uso do painel)**: `npm run db:migrate-data -- --from-supabase --replace` (copia dados, usuários e arquivos; confere contagens) → publicar em produção (merge na `main` ou Actions → `production`).
7. Você define a nova senha em **/admin/login → Esqueci minha senha**.
8. Depois de alguns dias estável: pausar o projeto da Vercel (sem excluir) e, com domínio próprio, configurar DNS na Cloudflare.

## 6. Testes executados

| Teste | Resultado |
|---|---|
| Typecheck (`tsc`) | OK |
| Testes unitários (vitest) | **36/36** (inclui tokens ES256, sessão adulterada/expirada, cookies do Neon Auth, nomes de arquivo, planilha .xlsx gerada e lida de volta) |
| Planilhas-modelo abertas no openpyxl | OK: filtros, listas suspensas, cabeçalho fixo, mescla |
| Build Next.js e build OpenNext (Cloudflare) | OK; Worker 1,83 MB gzip |
| **Versão de teste publicada** (`https://rb-assessoria.projeto-aprovacao.workers.dev`, 15/12/2026) | Páginas públicas, `/contato`, login, JWKS: 200; imagens servidas do banco; home com as imagens reais; `/admin` sem login → login. CPU medida: páginas em cache ~12 ms; regeneração da home ~0,75 s (uma vez por publicação); `/contato` passou a ser em cache (antes 0,3 s a cada visita) |
| Worker local (workerd/miniflare) | Páginas públicas 200, `/admin` → login, JWKS 200, cron sem segredo 401 (o simulador não acessa a internet a partir deste ambiente) |
| Esquema Neon × Supabase | Colunas, índices e políticas com assinatura idêntica |
| **RLS pela Data API real** (visitante, sem acesso, editor, admin, servidor) | **99/99 PASS** |
| Ponta a ponta no navegador contra o Neon de teste | Login (senha errada recusada), usuário sem papel barrado, admin acessa dashboard/leads/clientes/financeiro/mídia/usuários/conteúdo, upload de imagem (bytes idênticos, cache 1 ano), upload de documento, download sem login bloqueado, logout limpa cookies |
| **Migração dos dados reais** (Supabase → branch de teste, 15/12/2026) | 26/26 tabelas com contagem igual (505 leads), 4/4 imagens, 17 URLs reescritas para `/media/...`; checksums de conteúdo idênticos (leads, atividades, perfis, textos do site, FAQs, planos, serviços, auditoria, usuários). Painel e site abertos com os dados reais |

## 7. Custos estimados (todos no plano gratuito)

| Recurso | Limite gratuito | Uso estimado da RB | Folga |
|---|---|---|---|
| Workers — requisições | 100 mil/dia | 1–5 mil/dia (site + painel); imagens e arquivos estáticos não contam | ~20× |
| Workers — tamanho | 3 MB gzip | 1,83 MB | 40% |
| Workers — CPU | 10 ms por requisição | páginas em cache: 1–3 ms; páginas do painel: **a medir** (ver limitações) | — |
| KV | 100 mil leituras e 1 mil gravações/dia | ~2–5 mil leituras; ~50 gravações/dia (revalidação diária + publicações) | grande |
| Neon — compute | 100 CU-h/mês | 0,25 CU × ~3–6 h/dia ativo ≈ 25–45 CU-h (desliga após 5 min parado) | ~2× |
| Neon — armazenamento | 1 GB | ~15 MB hoje (+ imagens no driver db) | grande |
| Neon — tráfego | 5 GB/mês | < 0,5 GB (imagens ficam no cache da borda) | ~10× |
| Neon Auth | 60 mil usuários ativos/mês | 1–5 | — |
| **Total** | | | **R$ 0/mês** |

Nada exige cartão de crédito. O **R2** é opcional; a Cloudflare pede cartão para ativá-lo, mesmo no gratuito, e por isso ficou desligado.

## 8. Limitações identificadas

1. **CPU de 10 ms no Workers Free.** Páginas públicas saem do cache e ficam bem abaixo disso. Páginas pesadas do painel (funil com 505 leads, dashboard) podem passar do limite em alguns acessos (erro 1102). Isso será medido na versão de teste. Se acontecer: paginar o funil (sem custo) ou o Workers Paid (US$ 5/mês, só com sua autorização).
2. **Senhas não migram.** Cada usuário define a senha de novo pelo "Esqueci minha senha". Hoje é só você.
3. **Neon Free desliga o banco após 5 min parado.** O primeiro acesso depois disso leva ~0,5–1 s a mais; páginas públicas em cache não são afetadas. Se as 100 CU-h acabarem, o banco para até o mês seguinte, mas o site público continua no ar pelo cache.
4. **E-mails do Neon Auth** (redefinição de senha) saem do remetente padrão do Neon (`auth@mail.myneon.app`) até haver domínio próprio configurado.
5. **Documentos no driver db:** limite de 10 MB por arquivo (20 MB com R2). O banco tem 1 GB no total.
6. **Rascunhos de texto do site** são legíveis por qualquer usuário logado (já era assim no Supabase; visitantes não leem). Endurecimento opcional futuro.
7. **Simulador local da Cloudflare** não acessa a internet a partir deste ambiente. O teste do Worker com o banco real acontece na versão de teste (passo 4).
8. **Data API e Neon Auth** são serviços gerenciados recentes do Neon. Mitigação: backups lógicos (`npm run db:backup`) e restauração para qualquer ponto das últimas 6 h (nativa do Neon Free).

## 9. Rollback

- **Antes da virada:** nada muda; Vercel + Supabase seguem como estão.
- **Depois da virada:**
  1. Volte a divulgar/usar `rb-assessoria.vercel.app`; o último deploy da Vercel continua ativo, porque o `vercel.json` só desliga *novos* deploys automáticos.
  2. Se houve dados novos no Neon (leads etc.), exporte com `npm run db:backup` e eu reimporto no Supabase.
  3. Com domínio próprio: voltar o DNS para a Vercel.
  4. Para reverter o código: `git revert` do merge e reativar o deploy da Vercel (remover `"git": { "deploymentEnabled": false }`).
- O Supabase só é **lido** na migração e não é alterado nem excluído.

## 10. Checklist para publicação definitiva

- [x] Migração de teste dos dados reais conferida (contagens e checksums iguais)
- [ ] Apagar a secret key do Supabase usada no teste (foi exposta no chat) e criar outra para a virada
- [ ] Conta Cloudflare criada + `npm run cf:setup` (ou token para eu configurar)
- [ ] Segredos no GitHub Actions
- [ ] Versão de teste (`preview`) publicada e revisada por você: site, formulário, chatbot, painel
- [ ] Tempo de CPU das páginas do painel conferido na observabilidade da Cloudflare
- [ ] Branch `production` do Neon: esquema, Data API (JWKS do Worker), Neon Auth (cadastro desativado), compute 0,25 CU
- [ ] Janela de virada: migração final dos dados + conferência
- [ ] **Sua aprovação** → merge na `main` / deploy de produção
- [ ] Nova senha definida; login testado
- [ ] Webhook do ManyChat apontado para o novo endereço (se mudar)
- [ ] Após 7 dias estável: pausar projeto Vercel (sem excluir), apagar branch `teste-migracao` do Neon e a chave temporária do Supabase
- [ ] Com domínio: DNS na Cloudflare, `NEXT_PUBLIC_SITE_URL`, domínio confiável no Neon Auth, remetente de e-mail
