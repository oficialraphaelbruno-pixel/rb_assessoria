-- =====================================================================
-- RB Assessoria — camada de compatibilidade Supabase → Neon
-- Roda ANTES das migrations em supabase/migrations/ (que ficam inalteradas).
-- Pré-requisito: Data API do Neon provisionada na branch (cria o schema
-- auth com auth.uid()/auth.jwt() via pg_session_jwt e o papel authenticator).
-- Idempotente: pode rodar mais de uma vez.
-- =====================================================================

-- Papéis usados pelas policies (mesmos nomes do Supabase).
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin noinherit bypassrls; end if;
end $$;

-- A Data API troca para o papel do claim "role" do JWT (assinado pelo servidor do site).
-- ("authenticated" já é criado e concedido pelo próprio Neon; ignoramos se não for nosso.)
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    begin
      execute format('grant %I to authenticator', r);
    exception when insufficient_privilege then
      raise notice 'papel % já gerenciado pelo Neon', r;
    end;
  end loop;
end $$;

-- Extensões no schema "extensions", como no Supabase.
create schema if not exists extensions;
grant usage on schema extensions to anon, authenticated, service_role;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists unaccent with schema extensions;

-- Privilégios padrão equivalentes aos do Supabase: tudo liberado por GRANT e
-- controlado por RLS (as migrations revogam o que não deve ser público).
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- rb_auth: substitui o schema "auth" do Supabase (no Neon o schema auth
-- pertence à plataforma). O script scripts/db/aplicar-sql.mjs troca
-- automaticamente auth.users → rb_auth.users e auth.uid() → rb_auth.uid()
-- nas migrations de supabase/migrations/, que ficam inalteradas no Git.
--
-- rb_auth.users espelha os usuários do Neon Auth mantendo os MESMOS ids
-- (uuid) do Supabase: profiles, audit_log, created_by etc. continuam
-- apontando para as mesmas pessoas. neon_auth_id liga ao Neon Auth.
-- ---------------------------------------------------------------------
create schema if not exists rb_auth;
revoke all on schema rb_auth from public;
grant usage on schema rb_auth to anon, authenticated, service_role;

create table if not exists rb_auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  neon_auth_id text unique,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz
);
create unique index if not exists users_email_lower_idx on rb_auth.users (lower(email));
revoke all on rb_auth.users from public, anon, authenticated;
grant all on rb_auth.users to service_role;

-- Id do usuário do JWT da requisição (claim "sub"), validado pela Data API.
-- SECURITY DEFINER porque os papéis da API não têm acesso ao schema auth do Neon.
create or replace function rb_auth.uid()
returns uuid language sql stable security definer set search_path = '' as $$
  select nullif(auth.user_id(), '')::uuid;
$$;
revoke all on function rb_auth.uid() from public;
grant execute on function rb_auth.uid() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- storage: buckets e objetos. No Neon os bytes ficam na própria tabela
-- (driver "db"); com R2 configurado só os metadados ficam aqui.
-- ---------------------------------------------------------------------
create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[],
  created_at timestamptz not null default now()
);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets(id),
  name text not null,
  owner uuid,
  metadata jsonb not null default '{}'::jsonb,
  data bytea,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket_id, name)
);
alter table storage.objects enable row level security;
revoke all on schema storage from public;
grant usage on schema storage to service_role, authenticated;
grant all on all tables in schema storage to service_role;
