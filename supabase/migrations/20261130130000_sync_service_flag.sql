-- ReparoJá: sincroniza o indicador de oferta de serviços nos perfis.
-- Aplicar depois das migrations anteriores.
-- Esta migração não ativa cobrança nem cria assinaturas pagas.

alter table public.profiles_private
  add column if not exists oferece_servicos boolean not null default false;

alter table public.profiles_public
  add column if not exists oferece_servicos boolean not null default false;

-- Corrige registros já existentes.
update public.profiles_private
set oferece_servicos = (tipo = 'PRESTADOR')
where oferece_servicos is distinct from (tipo = 'PRESTADOR');

update public.profiles_public
set oferece_servicos = (tipo = 'PRESTADOR')
where oferece_servicos is distinct from (tipo = 'PRESTADOR');

-- Novos cadastros: mantém o indicador coerente com o tipo de perfil.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text := left(trim(coalesce(new.raw_user_meta_data ->> 'nome', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')),100);
  v_telefone text := left(trim(coalesce(new.raw_user_meta_data ->> 'telefone','')),25);
  v_nascimento date;
  v_tipo text := coalesce(new.raw_user_meta_data ->> 'tipo','CLIENTE');
  v_descricao text := left(trim(coalesce(new.raw_user_meta_data ->> 'descricao','')),1000);
  v_categorias text[] := array[]::text[];
  v_foto text := left(coalesce(new.raw_user_meta_data ->> 'foto_url',new.raw_user_meta_data ->> 'avatar_url',''),2048);
begin
  if v_nome = '' or v_telefone = '' or coalesce(new.raw_user_meta_data ->> 'data_nascimento','') !~ '^\d{4}-\d{2}-\d{2}$' then
    return new;
  end if;

  v_nascimento := (new.raw_user_meta_data ->> 'data_nascimento')::date;
  if v_nascimento > current_date - interval '18 years' or v_nascimento < current_date - interval '120 years' then
    raise exception 'É necessário ter entre 18 e 120 anos para criar uma conta.';
  end if;
  if v_tipo not in ('CLIENTE','PRESTADOR') then
    raise exception 'Tipo de conta inválido.';
  end if;

  if jsonb_typeof(new.raw_user_meta_data -> 'categorias') = 'array' then
    select coalesce(array_agg(value), array[]::text[])
    into v_categorias
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'categorias') as x(value)
    where value in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços');
  end if;

  insert into public.profiles_private(
    id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url,oferece_servicos
  ) values (
    new.id,v_nome,coalesce(new.email,''),v_telefone,v_nascimento,v_tipo,v_descricao,v_categorias,v_foto,(v_tipo = 'PRESTADOR')
  ) on conflict (id) do nothing;

  insert into public.profiles_public(
    id,nome,tipo,descricao,categorias,foto_url,oferece_servicos
  ) values (
    new.id,v_nome,v_tipo,v_descricao,v_categorias,v_foto,(v_tipo = 'PRESTADOR')
  ) on conflict (id) do nothing;

  return new;
end;
$$;

-- Cadastro complementar (OAuth) também preenche o indicador.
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
  v_private public.profiles_private;
  v_cats text[];
begin
  if v_user is null then
    raise exception 'Sessão obrigatória.' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_nome,''))) < 2 or char_length(trim(p_nome)) > 100 then
    raise exception 'Nome inválido.';
  end if;
  if char_length(regexp_replace(coalesce(p_telefone,''),'\D','','g')) not between 10 and 13 then
    raise exception 'Telefone inválido.';
  end if;
  if p_data_nascimento is null or p_data_nascimento > current_date - interval '18 years' or p_data_nascimento < current_date - interval '120 years' then
    raise exception 'É necessário ter entre 18 e 120 anos.';
  end if;
  if p_tipo not in ('CLIENTE','PRESTADOR') then
    raise exception 'Tipo de conta inválido.';
  end if;
  if exists(select 1 from public.profiles_private where id = v_user) then
    raise exception 'Perfil já cadastrado.';
  end if;

  select email into v_email from auth.users where id = v_user;
  select coalesce(array_agg(c),array[]::text[])
  into v_cats
  from (
    select distinct c
    from unnest(coalesce(p_categorias,'{}')) c
    where c in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços')
    limit 8
  ) allowed;

  insert into public.profiles_private(
    id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url,oferece_servicos
  ) values (
    v_user,trim(p_nome),coalesce(v_email,''),trim(p_telefone),p_data_nascimento,p_tipo,
    left(coalesce(p_descricao,''),1000),v_cats,left(coalesce(p_foto_url,''),2048),(p_tipo = 'PRESTADOR')
  ) returning * into v_private;

  insert into public.profiles_public(
    id,nome,tipo,descricao,categorias,foto_url,oferece_servicos
  ) values (
    v_user,v_private.nome,v_private.tipo,v_private.descricao,v_private.categorias,v_private.foto_url,(p_tipo = 'PRESTADOR')
  );

  return v_private;
end;
$$;

revoke all on function public.create_own_profile(text,text,date,text,text,text[],text) from public, anon;
grant execute on function public.create_own_profile(text,text,date,text,text,text[],text) to authenticated;

-- Edição do perfil: mantém os dados públicos e privados sincronizados.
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
  if v_user is null then
    raise exception 'Sessão obrigatória.' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_nome,''))) < 2 or char_length(trim(p_nome)) > 100 then
    raise exception 'Nome inválido.';
  end if;
  if char_length(trim(coalesce(p_telefone,''))) < 8 or char_length(trim(p_telefone)) > 25 then
    raise exception 'Telefone inválido.';
  end if;
  if char_length(coalesce(p_descricao,'')) > 1000 then
    raise exception 'Descrição muito longa.';
  end if;
  if char_length(coalesce(p_foto_url,'')) > 2048 then
    raise exception 'URL da foto muito longa.';
  end if;

  select coalesce(array_agg(c),array[]::text[])
  into v_categories
  from (
    select distinct c
    from unnest(coalesce(p_categorias,array[]::text[])) c
    where c in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços')
    limit 8
  ) allowed;

  update public.profiles_private
  set nome = trim(p_nome),
      telefone = trim(p_telefone),
      descricao = coalesce(p_descricao,''),
      categorias = v_categories,
      foto_url = coalesce(p_foto_url,''),
      oferece_servicos = (tipo = 'PRESTADOR')
  where id = v_user
  returning * into v_profile;

  if not found then
    raise exception 'Perfil não encontrado.';
  end if;

  update public.profiles_public
  set nome = v_profile.nome,
      descricao = v_profile.descricao,
      categorias = v_profile.categorias,
      foto_url = v_profile.foto_url,
      oferece_servicos = v_profile.oferece_servicos
  where id = v_user;

  return v_profile;
end;
$$;

revoke all on function public.update_own_profile(text,text,text,text[],text) from public, anon;
grant execute on function public.update_own_profile(text,text,text,text[],text) to authenticated;

notify pgrst, 'reload schema';
