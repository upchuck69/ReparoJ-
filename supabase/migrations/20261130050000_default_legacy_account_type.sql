-- ReparoJá: compatibilidade do perfil legado com cadastro sem escolha de papel.
-- Conta nova recebe tipo legado CLIENTE; a ativação de oferta deve ser controlada por oferece_servicos.
-- Não altera dados existentes nem permissões RLS.

create or replace function public.create_own_profile(
  p_nome text,
  p_telefone text,
  p_data_nascimento date,
  p_tipo text default 'CLIENTE',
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
  v_phone text := nullif(regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g'), '');
  v_tipo text := upper(coalesce(nullif(trim(p_tipo), ''), 'CLIENTE'));
begin
  if v_user is null then
    raise exception 'Sessão obrigatória.' using errcode = '42501';
  end if;

  if char_length(trim(coalesce(p_nome, ''))) not between 2 and 100 then
    raise exception 'Nome inválido.';
  end if;

  if v_phone is not null and (
    char_length(v_phone) not between 10 and 13
    or substring(v_phone from 1 for 2) not between '11' and '99'
  ) then
    raise exception 'Telefone inválido. Informe DDD e número ou deixe o campo vazio.';
  end if;

  if p_data_nascimento is null
     or p_data_nascimento > current_date - interval '18 years'
     or p_data_nascimento < current_date - interval '120 years' then
    raise exception 'É necessário ter entre 18 e 120 anos.';
  end if;

  if v_tipo not in ('CLIENTE', 'PRESTADOR') then
    v_tipo := 'CLIENTE';
  end if;

  if exists (select 1 from public.profiles_private where id = v_user) then
    raise exception 'Perfil já cadastrado.';
  end if;

  select email into v_email from auth.users where id = v_user;

  select coalesce(array_agg(c), array[]::text[])
    into v_cats
  from (
    select distinct c
    from unnest(coalesce(p_categorias, array[]::text[])) c
    where c in (
      'Elétrica', 'Hidráulica', 'Pintura', 'Construção e reformas',
      'Marcenaria', 'Informática', 'Eletrodomésticos', 'Outros serviços'
    )
    limit  8
  ) allowed;

  if v_tipo = 'CLIENTE' then
    v_cats := array[]::text[];
  end if;

  insert into public.profiles_private(
    id, nome, email, telefone, data_nascimento, tipo,
    descricao, categorias, foto_url
  )
  values (
    v_user, trim(p_nome), coalesce(v_email, ''), v_phone, p_data_nascimento,
    v_tipo, left(coalesce(p_descricao, ''), 1000), v_cats,
    left(coalesce(p_foto_url, ''), 2048)
  )
  returning * into v_private;

  insert into public.profiles_public(
    id, nome, tipo, descricao, categorias, foto_url
  )
  values (
    v_user, v_private.nome, v_private.tipo, v_private.descricao,
    v_private.categorias, v_private.foto_url
  );

  return v_private;
end;
$$;

revoke all on function public.create_own_profile(text, text, date, text, text, text[], text)
  from public, anon;
grant execute on function public.create_own_profile(text, text, date, text, text, text[], text)
  to authenticated;
