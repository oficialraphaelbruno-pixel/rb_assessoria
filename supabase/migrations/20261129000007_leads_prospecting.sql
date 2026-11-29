-- Campos para listas de prospecção: segmento do negócio, prioridade (nível de oportunidade) e Instagram
alter table public.leads add column if not exists segment text;
alter table public.leads add column if not exists priority text check (priority is null or priority in ('alta','media','baixa'));
alter table public.leads add column if not exists instagram_url text;
create index if not exists leads_priority_idx on public.leads (priority) where priority is not null;
create index if not exists leads_segment_idx on public.leads (segment) where segment is not null;
