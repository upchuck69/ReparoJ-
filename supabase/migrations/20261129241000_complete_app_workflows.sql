-- ReparoJa: completar RPCs esperadas pelo cliente web e suportar OAuth com perfil posterior.
-- Aplicar depois de 20261129240000_validate_new_accounts.sql.

-- OAuth precisa permitir criar a identidade primeiro e completar o perfil na tela dedicada.
-- Cadastro por e-mail continua exigindo os metadados completos no trigger.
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
  v_tipo text := coalesce(new.raw_user_meta_data ->> 'tipo','');
  v_descricao text := left(trim(coalesce(new.raw_user_meta_data ->> 'descricao','')),1000);
  v_categorias text[] := array[]::text[];
  v_foto text := left(coalesce(new.raw_user_meta_data ->> 'foto_url',''),2048);
  v_idade integer;
begin
  -- Google OAuth: a conta auth existe, mas o perfil será criado em completar-perfil.
  if coalesce(new.raw_app_meta_data ->> 'provider','') = 'google'
     and (v_nome = '' or v_telefone = '' or coalesce(new.raw_user_meta_data ->> 'data_nascimento','') = '') then
    return new;
  end if;

  if v_nome = '' or char_length(v_nome) < 2 then raise exception 'Informe o nome completo para criar a conta.'; end if;
  if char_length(v_telefone) < 10 or char_length(v_telefone) > 25 then raise exception 'Informe um telefone válido com DDD.'; end if;
  if coalesce(new.raw_user_meta_data ->> 'data_nascimento','') !~ '^\\d{4}-\\d{2}-\\d{2}$' then raise exception 'Data de nascimento inválida.'; end if;
  begin
    v_nascimento := (new.raw_user_meta_data ->> 'data_nascimento')::date;
  exception when others then raise exception 'Data de nascimento inválida.';
  end;
  v_idade := extract(year from age(current_date, v_nascimento))::integer;
  if v_idade < 18 or v_idade > 120 then raise exception 'É necessário ter pelo menos 18 anos para se cadastrar.'; end if;
  if v_tipo not in ('CLIENTE','PRESTADOR') then raise exception 'Tipo de conta inválido.'; end if;

  if jsonb_typeof(new.raw_user_meta_data -> 'categorias') = 'array' then
    select coalesce(array_agg(value),array[]::text[]) into v_categorias
    from (
      select value from jsonb_array_elements_text(new.raw_user_meta_data -> 'categorias') as x(value)
      where value in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços')
      limit  8
    ) allowed;
  end if;
  if v_tipo = 'CLIENTE' then v_categorias := array[]::text[]; end if;

  insert into public.profiles_private(id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,coalesce(new.email,''),v_telefone,v_nascimento,v_tipo,v_descricao,v_categorias,v_foto)
  on conflict (id) do nothing;
  insert into public.profiles_public(id,nome,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,v_tipo,v_descricao,v_categorias,v_foto)
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Completar o perfil de uma conta OAuth autenticada. Não aceita criar perfil para outro usuário.
create or replace function public.create_own_profile(
  p_nome text,
  p_telefone text,
  p_data_nascimento date,
  p_tipo text,
  p_descricao text default '',
  p_categorias text[] default '{}',
  p_foto_url text default ''
)
returns public.profiles_private
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_profile public.profiles_private;
  v_categories text[];
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode = '42501'; end if;
  if char_length(trim(coalesce(p_nome,''))) < 2 or char_length(trim(p_nome)) > 100 then raise exception 'Nome inválido.'; end if;
  if char_length(trim(coalesce(p_telefone,''))) < 10 or char_length(trim(p_telefone)) > 25 then raise exception 'Telefone inválido.'; end if;
  if p_data_nascimento is null or extract(year from age(current_date,p_data_nascimento)) < 18 or extract(year from age(current_date,p_data_nascimento)) > 120 then
    raise exception 'É necessário ter pelo menos 18 anos para se cadastrar.';
  end if;
  if p_tipo not in ('CLIENTE','PRESTADOR') then raise exception 'Tipo de conta inválido.'; end if;
  select email into v_email from auth.users where id = v_user;
  select coalesce(array_agg(c),array[]::text[]) into v_categories
  from (select distinct c from unnest(coalesce(p_categorias,array[]::text[])) c
    where c in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços')
    limit 8) allowed;
  if p_tipo = 'CLIENTE' then v_categories := array[]::text[]; end if;

  insert into public.profiles_private(id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url)
  values(v_user,trim(p_nome),coalesce(v_email,''),trim(p_telefone),p_data_nascimento,p_tipo,left(coalesce(p_descricao,''),1000),v_categories,left(coalesce(p_foto_url,''),2048))
  on conflict (id) do update set nome=excluded.nome,telefone=excluded.telefone,data_nascimento=excluded.data_nascimento,
    tipo=excluded.tipo,descricao=excluded.descricao,categorias=excluded.categorias,foto_url=excluded.foto_url
  returning * into v_profile;

  insert into public.profiles_public(id,nome,tipo,descricao,categorias,foto_url)
  values(v_user,v_profile.nome,v_profile.tipo,v_profile.descricao,v_profile.categorias,v_profile.foto_url)
  on conflict (id) do update set nome=excluded.nome,tipo=excluded.tipo,descricao=excluded.descricao,
    categorias=excluded.categorias,foto_url=excluded.foto_url;
  return v_profile;
end;
$$;

create or replace function public.update_service_request_details(
  p_request_id uuid,p_titulo text,p_descricao text,p_categoria text,
  p_localidade text,p_bairro text,p_valor_estimado numeric
)
returns public.service_requests
language plpgsql
security definer
set search_path = ''
as $$
declare v_user uuid := auth.uid(); v_request public.service_requests;
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode='42501'; end if;
  if char_length(trim(coalesce(p_titulo,''))) not between 5 and 120
    or char_length(trim(coalesce(p_descricao,''))) not between 15 and 2000
    or char_length(trim(coalesce(p_localidade,''))) < 2
    or char_length(trim(coalesce(p_bairro,''))) < 2 then raise exception 'Dados do chamado inválidos.'; end if;
  update public.service_requests set titulo=trim(p_titulo),descricao=trim(p_descricao),categoria=p_categoria,
    localidade=trim(p_localidade),bairro=trim(p_bairro),valor_estimado=p_valor_estimado
  where id=p_request_id and cliente_id=v_user and status in ('ABERTO','EM_NEGOCIACAO')
  returning * into v_request;
  if not found then raise exception 'Chamado não encontrado ou não pode mais ser editado.' using errcode='42501'; end if;
  return v_request;
end;
$$;

create or replace function public.respond_to_proposal(p_proposal_id uuid,p_status text)
returns public.proposals
language plpgsql
security definer
set search_path = ''
as $$
declare v_user uuid := auth.uid(); v_proposal public.proposals;
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode='42501'; end if;
  if p_status not in ('REJEITADA','CANCELADA') then raise exception 'Resposta inválida.'; end if;
  update public.proposals set status=p_status
  where id=p_proposal_id and status='PENDENTE'
    and ((p_status='REJEITADA' and cliente_id=v_user) or (p_status='CANCELADA' and prestador_id=v_user))
  returning * into v_proposal;
  if not found then raise exception 'Proposta não encontrada, não está pendente ou ação não autorizada.' using errcode='42501'; end if;
  return v_proposal;
end;
$$;

-- Upsert de contatos exige política de UPDATE além de INSERT.
drop policy if exists "participants update shared contact" on public.request_contacts;
create policy "participants update shared contact" on public.request_contacts
for update to authenticated
using (user_id = (select auth.uid()) and exists (
  select 1 from public.service_requests r where r.id=chamado_id
  and (r.cliente_id=(select auth.uid()) or r.prestador_contratado_id=(select auth.uid()))
))
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.service_requests r where r.id=chamado_id
  and (r.cliente_id=(select auth.uid()) or r.prestador_contratado_id=(select auth.uid()))
));

revoke all on function public.create_own_profile(text,text,date,text,text,text[],text) from public,anon;
revoke all on function public.update_service_request_details(uuid,text,text,text,text,text,numeric) from public,anon;
revoke all on function public.respond_to_proposal(uuid,text) from public,anon;
grant execute on function public.create_own_profile(text,text,date,text,text,text[],text) to authenticated;
grant execute on function public.update_service_request_details(uuid,text,text,text,text,text,numeric) to authenticated;
grant execute on function public.respond_to_proposal(uuid,text) to authenticated;

-- Habilita eventos Realtime usados pelas telas, sem duplicar associação.
do $$
declare t text;
begin
  foreach t in array array['service_requests','proposals','reviews','request_contacts'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname='supabase_realtime' and schemaname='public' and tablename=t
    ) then
      execute format('alter publication supabase_realtime add table public.%I',t);
    end if;
  end loop;
end $$;
