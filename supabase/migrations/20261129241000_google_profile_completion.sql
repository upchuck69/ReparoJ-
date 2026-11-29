-- Permite OAuth com perfil pendente e cria o perfil após o formulário de conclusão.
-- Corrige o fluxo do Google: o provedor não fornece telefone/data de nascimento/tipo.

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
  v_foto text := left(coalesce(new.raw_user_meta_data ->> 'foto_url', new.raw_user_meta_data ->> 'avatar_url',''),2048);
begin
  -- OAuth pode criar a identidade primeiro; o perfil será criado pelo RPC autenticado.
  if v_nome = '' or v_telefone = '' or coalesce(new.raw_user_meta_data ->> 'data_nascimento','') !~ '^\d{4}-\d{2}-\d{2}$' then
    return new;
  end if;

  begin
    v_nascimento := (new.raw_user_meta_data ->> 'data_nascimento')::date;
  exception when others then
    return new;
  end;

  if extract(year from age(current_date, v_nascimento)) < 18
     or extract(year from age(current_date, v_nascimento)) > 120
     or v_tipo not in ('CLIENTE','PRESTADOR') then
    return new;
  end if;

  if jsonb_typeof(new.raw_user_meta_data -> 'categorias') = 'array' then
    select coalesce(array_agg(value), array[]::text[]) into v_categorias
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'categorias') as x(value)
    where value in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços');
  end if;

  insert into public.profiles_private(id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,coalesce(new.email,''),v_telefone,v_nascimento,v_tipo,v_descricao,
    case when v_tipo = 'PRESTADOR' then v_categorias else array[]::text[] end,v_foto)
  on conflict (id) do nothing;

  insert into public.profiles_public(id,nome,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,v_tipo,v_descricao,
    case when v_tipo = 'PRESTADOR' then v_categorias else array[]::text[] end,v_foto)
  on conflict (id) do nothing;
  return new;
end;
$$;

create or replace function public.create_own_profile(
  p_nome text,
  p_telefone text,
  p_data_nascimento date,
  p_tipo text,
  p_descricao text default '',
  p_categorias text[] default array[]::text[],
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
  v_categorias text[];
begin
  if v_user is null then
    raise exception 'Sessão obrigatória.' using errcode = '42501';
  end if;
  if char_length(trim(coalesce(p_nome,''))) < 2 or char_length(trim(coalesce(p_nome,''))) > 100 then
    raise exception 'Informe um nome válido.';
  end if;
  if char_length(regexp_replace(coalesce(p_telefone,''), '\D', '', 'g')) not between 10 and 13 then
    raise exception 'Informe um telefone válido com DDD.';
  end if;
  if p_data_nascimento is null or extract(year from age(current_date,p_data_nascimento)) not between 18 and 120 then
    raise exception 'É necessário ter entre 18 e 120 anos.';
  end if;
  if p_tipo not in ('CLIENTE','PRESTADOR') then
    raise exception 'Tipo de conta inválido.';
  end if;

  select email into v_email from auth.users where id = v_user;
  select coalesce(array_agg(c),array[]::text[]) into v_categorias
  from unnest(coalesce(p_categorias,array[]::text[])) c
  where c in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços');

  insert into public.profiles_private(id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url)
  values(v_user,trim(p_nome),coalesce(v_email,''),trim(p_telefone),p_data_nascimento,p_tipo,
    left(trim(coalesce(p_descricao,'')),1000),
    case when p_tipo = 'PRESTADOR' then v_categorias else array[]::text[] end,
    left(coalesce(p_foto_url,''),2048))
  on conflict (id) do update set
    nome=excluded.nome, telefone=excluded.telefone, data_nascimento=excluded.data_nascimento,
    tipo=excluded.tipo, descricao=excluded.descricao, categorias=excluded.categorias,
    foto_url=excluded.foto_url, updated_at=now()
  returning * into v_profile;

  insert into public.profiles_public(id,nome,tipo,descricao,categorias,foto_url)
  values(v_user,v_profile.nome,v_profile.tipo,v_profile.descricao,v_profile.categorias,v_profile.foto_url)
  on conflict (id) do update set
    nome=excluded.nome, tipo=excluded.tipo, descricao=excluded.descricao,
    categorias=excluded.categorias, foto_url=excluded.foto_url, updated_at=now();

  return v_profile;
end;
$$;

revoke all on function public.create_own_profile(text,text,date,text,text,text[],text) from public, anon;
grant execute on function public.create_own_profile(text,text,date,text,text,text[],text) to authenticated;
