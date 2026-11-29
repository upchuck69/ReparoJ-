-- ===== 20261129230000_initial_schema.sql =====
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


-- ===== 20261129233000_secure_workflows.sql =====
-- Endurecimento das regras e operações transacionais do ReparoJá.
-- Aplicar após 20261129230000_initial_schema.sql.

-- Perfis de clientes não devem ser listáveis publicamente.
drop policy if exists "public profiles readable" on public.profiles_public;
create policy "providers and own public profile readable" on public.profiles_public
for select to authenticated
using (tipo = 'PRESTADOR' or id = (select auth.uid()));

-- Não permitir alterações diretas de status/contratação/reputação pelo cliente.
drop policy if exists "client updates own request" on public.service_requests;
drop policy if exists "participants update proposal" on public.proposals;

create or replace function public.accept_proposal(p_proposal_id uuid)
returns public.service_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_proposal public.proposals;
  v_request public.service_requests;
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode = '42501'; end if;

  select * into v_proposal
  from public.proposals
  where id = p_proposal_id
  for update;

  if not found then raise exception 'Proposta não encontrada.'; end if;
  if v_proposal.cliente_id <> v_user then raise exception 'Somente o cliente pode aceitar.' using errcode = '42501'; end if;
  if v_proposal.status <> 'PENDENTE' then raise exception 'Proposta não está pendente.'; end if;

  select * into v_request
  from public.service_requests
  where id = v_proposal.chamado_id
  for update;

  if not found or v_request.status not in ('ABERTO','EM_NEGOCIACAO') then
    raise exception 'Chamado não está disponível para contratação.';
  end if;

  update public.service_requests
  set status = 'CONTRATADO',
      prestador_contratado_id = v_proposal.prestador_id,
      prestador_contratado_nome = v_proposal.prestador_nome,
      proposta_aceita_id = v_proposal.id,
      valor_contratado = v_proposal.valor,
      historico = historico || jsonb_build_array(jsonb_build_object(
        'status','CONTRATADO','alteradoPor',v_user,
        'alteradoPorNome',v_request.cliente_nome,
        'observacao','Proposta aceita.','em',now()
      ))
  where id = v_request.id
  returning * into v_request;

  update public.proposals
  set status = case when id = v_proposal.id then 'ACEITA' else 'REJEITADA' end
  where chamado_id = v_request.id and status = 'PENDENTE';

  return v_request;
end;
$$;

create or replace function public.transition_service_request(
  p_request_id uuid,
  p_new_status text
)
returns public.service_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_request public.service_requests;
  v_actor_name text;
  v_allowed boolean := false;
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode = '42501'; end if;
  select * into v_request from public.service_requests where id = p_request_id for update;
  if not found then raise exception 'Chamado não encontrado.'; end if;

  select nome into v_actor_name from public.profiles_private where id = v_user;
  if v_request.cliente_id = v_user and p_new_status = 'CANCELADO'
     and v_request.status in ('ABERTO','EM_NEGOCIACAO') then v_allowed := true; end if;
  if v_request.prestador_contratado_id = v_user and p_new_status = 'EM_ANDAMENTO'
     and v_request.status = 'CONTRATADO' then v_allowed := true; end if;
  if v_request.cliente_id = v_user and p_new_status = 'CONCLUIDO'
     and v_request.status = 'EM_ANDAMENTO' then v_allowed := true; end if;
  if not v_allowed then raise exception 'Transição de status não autorizada.' using errcode = '42501'; end if;

  update public.service_requests
  set status = p_new_status,
      avaliado = case when p_new_status = 'CONCLUIDO' then false else avaliado end,
      historico = historico || jsonb_build_array(jsonb_build_object(
        'status',p_new_status,'alteradoPor',v_user,
        'alteradoPorNome',coalesce(v_actor_name,'Usuário'),
        'observacao','Status atualizado.','em',now()
      ))
  where id = p_request_id
  returning * into v_request;

  if p_new_status = 'CONCLUIDO' then
    update public.profiles_public
    set total_concluidos = total_concluidos + 1
    where id = v_request.prestador_contratado_id;
  end if;
  return v_request;
end;
$$;

create or replace function public.submit_service_review(
  p_request_id uuid,
  p_nota integer,
  p_comentario text default ''
)
returns public.reviews
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_request public.service_requests;
  v_review public.reviews;
  v_name text;
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode = '42501'; end if;
  if p_nota < 1 or p_nota > 5 then raise exception 'Nota deve ser de 1 a 5.'; end if;
  if char_length(coalesce(p_comentario,'')) > 800 then raise exception 'Comentário muito longo.'; end if;

  select * into v_request from public.service_requests where id = p_request_id for update;
  if not found or v_request.cliente_id <> v_user then
    raise exception 'Chamado não encontrado ou acesso negado.' using errcode = '42501';
  end if;
  if v_request.status <> 'CONCLUIDO' or v_request.avaliado then
    raise exception 'Somente serviços concluídos e ainda não avaliados podem receber avaliação.';
  end if;

  select nome into v_name from public.profiles_private where id = v_user;
  insert into public.reviews(chamado_id,chamado_titulo,cliente_id,cliente_nome,prestador_id,nota,comentario)
  values (v_request.id,v_request.titulo,v_user,coalesce(v_name,'Cliente'),v_request.prestador_contratado_id,p_nota,left(coalesce(p_comentario,''),800))
  returning * into v_review;

  update public.service_requests set avaliado = true where id = p_request_id;

  update public.profiles_public
  set total_avaliacoes = total_avaliacoes + 1,
      media_avaliacoes = round(((media_avaliacoes * total_avaliacoes + p_nota) / (total_avaliacoes + 1))::numeric, 2)
  where id = v_request.prestador_contratado_id;

  return v_review;
end;
$$;

-- RPCs executáveis apenas por usuários autenticados.
revoke all on function public.accept_proposal(uuid) from public, anon;
revoke all on function public.transition_service_request(uuid,text) from public, anon;
revoke all on function public.submit_service_review(uuid,integer,text) from public, anon;
grant execute on function public.accept_proposal(uuid) to authenticated;
grant execute on function public.transition_service_request(uuid,text) to authenticated;
grant execute on function public.submit_service_review(uuid,integer,text) to authenticated;

-- A proposta só pode ser criada por um perfil PRESTADOR e para chamado disponível.
create or replace function public.validate_new_proposal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.service_requests;
  v_provider public.profiles_private;
begin
  if new.prestador_id <> auth.uid() then raise exception 'Prestador inválido.' using errcode = '42501'; end if;
  select * into v_provider from public.profiles_private where id = new.prestador_id;
  if not found or v_provider.tipo <> 'PRESTADOR' then raise exception 'Somente prestadores cadastrados podem enviar propostas.'; end if;
  select * into v_request from public.service_requests where id = new.chamado_id;
  if not found or v_request.status not in ('ABERTO','EM_NEGOCIACAO') then raise exception 'Chamado indisponível para propostas.'; end if;
  if new.cliente_id <> v_request.cliente_id or new.chamado_titulo <> v_request.titulo then
    raise exception 'Dados da proposta não correspondem ao chamado.';
  end if;
  return new;
end;
$$;
drop trigger if exists validate_new_proposal on public.proposals;
create trigger validate_new_proposal before insert on public.proposals
for each row execute function public.validate_new_proposal();


-- ===== 20261129234500_auth_profiles.sql =====
-- Controles adicionais de identidade e perfil.
-- A criação de perfis ocorre automaticamente pelo trigger de auth.users.

drop policy if exists "private profile insert own" on public.profiles_private;
drop policy if exists "private profile update own" on public.profiles_private;
drop policy if exists "public profile insert own" on public.profiles_public;
drop policy if exists "public profile update own" on public.profiles_public;
drop policy if exists "client creates review" on public.reviews;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text := left(trim(coalesce(new.raw_user_meta_data ->> 'nome', new.raw_user_meta_data ->> 'full_name', '')),100);
  v_telefone text := left(trim(coalesce(new.raw_user_meta_data ->> 'telefone','')),25);
  v_nascimento date;
  v_tipo text := coalesce(new.raw_user_meta_data ->> 'tipo','CLIENTE');
  v_descricao text := left(trim(coalesce(new.raw_user_meta_data ->> 'descricao','')),1000);
  v_categorias text[] := array[]::text[];
  v_foto text := left(coalesce(new.raw_user_meta_data ->> 'foto_url',''),2048);
begin
  if v_nome = '' then v_nome := left(coalesce(new.email,'Novo usuário'),100); end if;
  if coalesce(new.raw_user_meta_data ->> 'data_nascimento','') ~ '^\d{4}-\d{2}-\d{2}$' then
    v_nascimento := (new.raw_user_meta_data ->> 'data_nascimento')::date;
  else
    v_nascimento := date '1900-01-01';
  end if;
  if v_tipo not in ('CLIENTE','PRESTADOR') then v_tipo := 'CLIENTE'; end if;
  if jsonb_typeof(new.raw_user_meta_data -> 'categorias') = 'array' then
    select coalesce(array_agg(value),array[]::text[]) into v_categorias
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'categorias') as x(value)
    where value in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços')
    limit 8;
  end if;

  insert into public.profiles_private(id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,coalesce(new.email,''),v_telefone,v_nascimento,v_tipo,v_descricao,v_categorias,v_foto);

  insert into public.profiles_public(id,nome,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,v_tipo,v_descricao,v_categorias,v_foto);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_reparoja on auth.users;
create trigger on_auth_user_created_reparoja
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.update_own_profile(
  p_nome text,
  p_telefone text,
  p_descricao text,
  p_categorias text[],
  p_foto_url text default ''
)
returns public.profiles_private
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_profile public.profiles_private;
  v_categories text[];
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode = '42501'; end if;
  if char_length(trim(coalesce(p_nome,''))) < 2 or char_length(trim(p_nome)) > 100 then raise exception 'Nome inválido.'; end if;
  if char_length(trim(coalesce(p_telefone,''))) < 8 or char_length(trim(p_telefone)) > 25 then raise exception 'Telefone inválido.'; end if;
  if char_length(coalesce(p_descricao,'')) > 1000 then raise exception 'Descrição muito longa.'; end if;
  if char_length(coalesce(p_foto_url,'')) > 2048 then raise exception 'URL da foto muito longa.'; end if;

  select coalesce(array_agg(c),array[]::text[]) into v_categories
  from (select distinct c from unnest(coalesce(p_categorias,array[]::text[])) c
    where c in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços')
    limit 8) allowed;

  update public.profiles_private
  set nome = trim(p_nome), telefone = trim(p_telefone),
      descricao = coalesce(p_descricao,''), categorias = v_categories,
      foto_url = coalesce(p_foto_url,'')
  where id = v_user returning * into v_profile;

  if not found then raise exception 'Perfil não encontrado.'; end if;

  update public.profiles_public
  set nome = v_profile.nome, descricao = v_profile.descricao,
      categorias = v_profile.categorias, foto_url = v_profile.foto_url
  where id = v_user;

  return v_profile;
end;
$$;

revoke all on function public.update_own_profile(text,text,text,text[],text) from public, anon;
grant execute on function public.update_own_profile(text,text,text,text[],text) to authenticated;
