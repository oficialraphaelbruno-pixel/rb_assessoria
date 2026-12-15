-- =====================================================================
-- RB Assessoria — funções exclusivas do Neon (rodar DEPOIS das migrations)
-- Todas são SECURITY DEFINER e executáveis só pelo service_role
-- (o servidor do site). Visitantes e usuários não conseguem chamá-las.
-- Idempotente.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Vincula a conta do Neon Auth ao usuário interno (rb_auth.users).
-- 1) já vinculado → devolve o id;
-- 2) usuário migrado do Supabase com o mesmo e-mail e ainda sem vínculo →
--    vincula SOMENTE se o e-mail estiver verificado no Neon Auth;
-- 3) senão cria um usuário novo (o gatilho cria o perfil "pending", sem acesso).
-- ---------------------------------------------------------------------
create or replace function public.auth_link_user(p_neon_id text, p_email text, p_email_verified boolean)
returns uuid language plpgsql security definer set search_path = public, rb_auth as $$
declare v uuid;
begin
  if coalesce(trim(p_neon_id), '') = '' then raise exception 'invalid_user'; end if;
  select id into v from rb_auth.users where neon_auth_id = p_neon_id;
  if v is null and p_email_verified then
    update rb_auth.users set neon_auth_id = p_neon_id
     where lower(email) = lower(trim(p_email)) and neon_auth_id is null
     returning id into v;
  end if;
  if v is null then
    insert into rb_auth.users (email, neon_auth_id) values (lower(trim(p_email)), p_neon_id)
    on conflict do nothing
    returning id into v;
    if v is null then raise exception 'email_in_use'; end if;
  end if;
  update rb_auth.users set last_sign_in_at = now() where id = v;
  return v;
end $$;
revoke execute on function public.auth_link_user(text, text, boolean) from public, anon, authenticated;
grant execute on function public.auth_link_user(text, text, boolean) to service_role;

-- ---------------------------------------------------------------------
-- Armazenamento de arquivos no Postgres (driver "db").
-- Respeita os limites e tipos de cada bucket.
-- ---------------------------------------------------------------------
create or replace function public.storage_write(p_bucket text, p_name text, p_mime text, p_data_b64 text, p_owner uuid default null)
returns void language plpgsql security definer set search_path = public, storage as $$
declare b storage.buckets; d bytea;
begin
  select * into b from storage.buckets where id = p_bucket;
  if not found then raise exception 'bucket_not_found'; end if;
  if p_name is null or p_name !~ '^[a-z0-9][a-z0-9/._-]{0,250}$' or p_name like '%..%' then raise exception 'invalid_name'; end if;
  if b.allowed_mime_types is not null and not (p_mime = any (b.allowed_mime_types)) then raise exception 'mime_not_allowed'; end if;
  d := decode(p_data_b64, 'base64');
  if b.file_size_limit is not null and length(d) > b.file_size_limit then raise exception 'too_large'; end if;
  insert into storage.objects (bucket_id, name, owner, metadata, data)
  values (p_bucket, p_name, p_owner, jsonb_build_object('mimetype', p_mime, 'size', length(d)), d);
end $$;

-- Só registra metadados (arquivo guardado no R2).
create or replace function public.storage_register(p_bucket text, p_name text, p_mime text, p_size bigint, p_owner uuid default null)
returns void language plpgsql security definer set search_path = public, storage as $$
begin
  insert into storage.objects (bucket_id, name, owner, metadata)
  values (p_bucket, p_name, p_owner, jsonb_build_object('mimetype', p_mime, 'size', p_size, 'driver', 'r2'));
end $$;

-- Devolve o conteúdo em base64 (JSON) — previsível na Data API, sem modo binário.
drop function if exists public.storage_read(text, text);
create or replace function public.storage_read(p_bucket text, p_name text)
returns text language sql stable security definer set search_path = public, storage as $$
  select encode(data, 'base64') from storage.objects where bucket_id = p_bucket and name = p_name and data is not null;
$$;

create or replace function public.storage_remove(p_bucket text, p_names text[])
returns integer language plpgsql security definer set search_path = public, storage as $$
declare n integer;
begin
  delete from storage.objects where bucket_id = p_bucket and name = any (p_names);
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.storage_write(text, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.storage_register(text, text, text, bigint, uuid) from public, anon, authenticated;
revoke execute on function public.storage_read(text, text) from public, anon, authenticated;
revoke execute on function public.storage_remove(text, text[]) from public, anon, authenticated;
grant execute on function public.storage_write(text, text, text, text, uuid) to service_role;
grant execute on function public.storage_register(text, text, text, bigint, uuid) to service_role;
grant execute on function public.storage_read(text, text) to service_role;
grant execute on function public.storage_remove(text, text[]) to service_role;

-- O papel "anonymous" criado pela Data API não é usado (o site usa "anon").
revoke all on all tables in schema public from anonymous;
