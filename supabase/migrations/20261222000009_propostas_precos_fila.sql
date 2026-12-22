-- Tabela de preços interna, propostas com link, fila "Abordar hoje" e chatbot na Cloudflare.
-- VALORES não entram aqui: o repositório é público. Eles são cadastrados pelo painel.

create table if not exists public.price_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'projeto' check (kind in ('mensal','projeto')),
  name text not null,
  summary text,
  includes jsonb not null default '[]'::jsonb,
  setup_cents integer check (setup_cents >= 0),
  month_cents integer check (month_cents >= 0),
  min_setup_cents integer check (min_setup_cents >= 0),
  min_month_cents integer check (min_month_cents >= 0),
  setup_hours integer check (setup_hours >= 0),
  month_hours integer check (month_hours >= 0),
  market text,
  plan_id uuid references public.plans(id) on delete set null,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.private_notes (
  key text primary key,
  title text not null,
  content text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity,
  token text not null unique check (length(token) >= 32),
  lead_id uuid references public.leads(id) on delete cascade,
  client_name text not null,
  title text not null,
  intro text,
  items jsonb not null default '[]'::jsonb,
  setup_cents integer not null default 0 check (setup_cents >= 0),
  month_cents integer not null default 0 check (month_cents >= 0),
  min_months integer not null default 0 check (min_months between 0 and 36),
  conditions text,
  valid_until date not null,
  version integer not null default 1,
  status text not null default 'rascunho' check (status in ('rascunho','enviada','vista','aceita','recusada','cancelada')),
  sent_at timestamptz,
  first_viewed_at timestamptz,
  views integer not null default 0,
  accepted_at timestamptz,
  accepted_name text,
  accepted_ip_hash text,
  declined_at timestamptz,
  decline_reason text,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists proposals_lead_idx on public.proposals (lead_id, created_at desc);

do $$ declare t text; begin
  foreach t in array array['price_items','private_notes','proposals'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s: admin all" on public.%I', t, t);
    execute format('create policy "%s: admin all" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t, t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    execute format('drop trigger if exists t_%s_upd on public.%I', t, t);
    execute format('create trigger t_%s_upd before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- Fila: marca números que não têm WhatsApp para não voltarem.
alter table public.leads add column if not exists no_whatsapp boolean not null default false;

-- Agente de captação: guarda a última sugestão na ficha do lead.
alter table public.leads add column if not exists agent_suggestion jsonb;

-- Chatbot com o Workers AI da própria Cloudflare (cota diária gratuita, sem chave).
alter table public.chat_settings drop constraint if exists chat_settings_provider_check;
alter table public.chat_settings add constraint chat_settings_provider_check check (provider in ('anthropic','openai','cloudflare'));

notify pgrst, 'reload schema';
