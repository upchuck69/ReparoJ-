-- ReparoJá: esquema inicial PostgreSQL/Supabase.
-- A migração não importa automaticamente os documentos existentes do Firestore.
create extension if not exists pgcrypto;

create table if not exists public.profiles_private (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 2 and 100),
  email text not null,
  telefone text not null check (char_length(telefone) between 8 and 25),
  data_nascimento date not null,
  tipo text not null check (tipo in ('CLIENTE','PRESTADOR')),
  descricao text not null default '' check (char_length(descricao) <= 1000),
  categorias text[] not null default '{}',
  foto_url text not null default '',
  media_avaliacoes numeric(3,2) not null default 0 check (media_avaliacoes between 0 and 5),
  total_avaliacoes integer not null default 0 check (total_avaliacoes >= 0),
  total_concluidos integer not null default 0 check (total_concluidos >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles_public (
  id uuid primary key references public.profiles_private(id) on delete cascade,
  nome text not null,
  tipo text not null check (tipo in ('CLIENTE','PRESTADOR')),
  descricao text not null default '',
  categorias text[] not null default '{}',
  foto_url text not null default '',
  media_avaliacoes numeric(3,2) not null default 0 check (media_avaliacoes between 0 and 5),
  total_avaliacoes integer not null default 0,
  total_concluidos integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.service_requests (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.profiles_private(id),
  cliente_nome text not null,
  titulo text not null check (char_length(titulo) between 5 and 120),
  descricao text not null check (char_length(descricao) between 15 and 2000),
  categoria text not null,
  localidade text not null,
  bairro text not null,
  valor_estimado numeric(12,2) check (valor_estimado is null or valor_estimado between 0 and 1000000),
  status text not null default 'ABERTO' check (status in ('ABERTO','EM_NEGOCIACAO','CONTRATADO','EM_ANDAMENTO','CONCLUIDO','CANCELADO')),
  prestador_contratado_id uuid references public.profiles_private(id),
  prestador_contratado_nome text,
  proposta_aceita_id uuid,
  valor_contratado numeric(12,2),
  avaliado boolean not null default false,
  historico jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  chamado_id uuid not null references public.service_requests(id) on delete cascade,
  chamado_titulo text not null,
  cliente_id uuid not null references public.profiles_private(id),
  prestador_id uuid not null references public.profiles_private(id),
  prestador_nome text not null,
  valor numeric(12,2) not null check (valor > 0 and valor <= 1000000),
  descricao text not null check (char_length(descricao) between 10 and 1500),
  prazo text not null check (char_length(prazo) between 2 and 80),
  status text not null default 'PENDENTE' check (status in ('PENDENTE','ACEITA','REJEITADA','CANCELADA')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (chamado_id, prestador_id)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  chamado_id uuid not null unique references public.service_requests(id),
  chamado_titulo text not null,
  cliente_id uuid not null references public.profiles_private(id),
  cliente_nome text not null,
  prestador_id uuid not null references public.profiles_private(id),
  nota integer not null check (nota between 1 and 5),
  comentario text not null default '' check (char_length(comentario) <= 800),
  created_at timestamptz not null default now()
);

create table if not exists public.request_contacts (
  id uuid primary key default gen_random_uuid(),
  chamado_id uuid not null references public.service_requests(id) on delete cascade,
  user_id uuid not null references public.profiles_private(id),
  nome text not null,
  telefone text not null,
  updated_at timestamptz not null default now(),
  unique (chamado_id, user_id)
);

create index if not exists service_requests_cliente_idx on public.service_requests(cliente_id, created_at desc);
create index if not exists service_requests_status_idx on public.service_requests(status, created_at desc);
create index if not exists service_requests_prestador_idx on public.service_requests(prestador_contratado_id);
create index if not exists proposals_cliente_idx on public.proposals(cliente_id, created_at desc);
create index if not exists proposals_prestador_idx on public.proposals(prestador_id, created_at desc);
create index if not exists reviews_prestador_idx on public.reviews(prestador_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles_private','profiles_public','service_requests','proposals','request_contacts'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

alter table public.profiles_private enable row level security;
alter table public.profiles_public enable row level security;
alter table public.service_requests enable row level security;
alter table public.proposals enable row level security;
alter table public.reviews enable row level security;
alter table public.request_contacts enable row level security;

-- Dados privados: somente o próprio titular.
create policy "private profile select own" on public.profiles_private for select to authenticated using (id = (select auth.uid()));
create policy "private profile insert own" on public.profiles_private for insert to authenticated with check (id = (select auth.uid()));
create policy "private profile update own" on public.profiles_private for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Perfil público: prestadores podem ser descobertos; usuários autenticados consultam perfis.
create policy "public profiles readable" on public.profiles_public for select to authenticated using (true);
create policy "public profile insert own" on public.profiles_public for insert to authenticated with check (id = (select auth.uid()));
create policy "public profile update own" on public.profiles_public for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Chamados: cliente dono gerencia; prestadores autenticados visualizam chamados abertos/negociação.
create policy "request visibility" on public.service_requests for select to authenticated
using (cliente_id = (select auth.uid()) or prestador_contratado_id = (select auth.uid()) or status in ('ABERTO','EM_NEGOCIACAO'));
create policy "client creates request" on public.service_requests for insert to authenticated
with check (cliente_id = (select auth.uid()) and status = 'ABERTO');
create policy "client updates own request" on public.service_requests for update to authenticated
using (cliente_id = (select auth.uid())) with check (cliente_id = (select auth.uid()));

-- Propostas: cliente e prestador envolvidos têm acesso; somente prestador cria a própria.
create policy "proposal participants read" on public.proposals for select to authenticated
using (cliente_id = (select auth.uid()) or prestador_id = (select auth.uid()));
create policy "provider creates proposal" on public.proposals for insert to authenticated
with check (prestador_id = (select auth.uid()) and status = 'PENDENTE');
create policy "participants update proposal" on public.proposals for update to authenticated
using (cliente_id = (select auth.uid()) or prestador_id = (select auth.uid()))
with check (cliente_id = (select auth.uid()) or prestador_id = (select auth.uid()));

create policy "reviews visible to authenticated" on public.reviews for select to authenticated using (true);
create policy "client creates review" on public.reviews for insert to authenticated
with check (cliente_id = (select auth.uid()) and exists (
  select 1 from public.service_requests r
  where r.id = chamado_id and r.cliente_id = (select auth.uid()) and r.status = 'CONCLUIDO' and r.avaliado = false
));

create policy "contacts visible to participants" on public.request_contacts for select to authenticated
using (user_id = (select auth.uid()) or exists (
  select 1 from public.service_requests r where r.id = chamado_id
  and (r.cliente_id = (select auth.uid()) or r.prestador_contratado_id = (select auth.uid()))
));
create policy "participants share contact" on public.request_contacts for insert to authenticated
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.service_requests r where r.id = chamado_id
  and (r.cliente_id = (select auth.uid()) or r.prestador_contratado_id = (select auth.uid()))
));

-- Storage de avatares: bucket público para leitura, upload restrito à pasta do usuário.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars','avatars',true,2097152,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "avatar images public read" on storage.objects for select using (bucket_id = 'avatars');
create policy "users upload own avatar" on storage.objects for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users update own avatar" on storage.objects for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
