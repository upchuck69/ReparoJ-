-- ReparoJá: compatibilidade do RPC de atualização de perfil com o formulário atual.
-- Incremental e idempotente. Preserva os RPCs antigos, RLS e dados existentes.
-- CPF/CNPJ permanece exclusivamente em profiles_private.

alter table public.profiles_private
  add column if not exists cpf_cnpj text,
  add column if not exists cidade text not null default '',
  add column if not exists estado text not null default '',
  add column if not exists exibir_telefone boolean not null default false,
  add column if not exists modo_ativo boolean not null default true,
  add column if not exists notificacoes_email boolean not null default true,
  add column if not exists oferece_servicos boolean not null default false;

alter table public.profiles_public
  add column if not exists cidade text not null default '',
  add column if not exists estado text not null default '',
  add column if not exists exibir_telefone boolean not null default false,
  add column if not exists modo_ativo boolean not null default true,
  add column if not exists oferece_servicos boolean not null default false;

create or replace function public.update_own_profile(
  p_categorias text[],
  p_cidade text,
  p_cpf_cnpj text,
  p_descricao text,
  p_estado text,
  p_exibir_telefone boolean,
  p_foto_url text,
  p_modo_ativo boolean,
  p_nome text,
  p_notificacoes_email boolean,
  p_oferece_servicos boolean,
  p_telefone text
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
  v_phone text := nullif(regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g'), '');
  v_cpf_cnpj text := nullif(regexp_replace(coalesce(p_cpf_cnpj, ''), '[^0-9]', '', 'g'), '');
  v_city text := left(trim(coalesce(p_cidade, '')), 100);
  v_state text := upper(left(trim(coalesce(p_estado, '')), 2));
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

  if char_length(coalesce(p_descricao, '')) > 1000
     or char_length(coalesce(p_foto_url, '')) > 2048 then
    raise exception 'Descrição ou URL da foto excede o limite permitido.';
  end if;

  if char_length(coalesce(p_cidade, '')) > 100
     or (coalesce(trim(p_estado), '') <> '' and trim(p_estado) !~ '^[A-Za-z]{2}
    raise exception 'Cidade ou estado inválido.';
  end if;

  if v_cpf_cnpj is not null and char_length(v_cpf_cnpj) not in (11, 14) then
    raise exception 'CPF/CNPJ inválido.';
  end if;

  select coalesce(array_agg(c), array[]::text[])
    into v_categories
  from (
    select distinct c
    from unnest(coalesce(p_categorias, array[]::text[])) c
    where c in (
      'Elétrica', 'Hidráulica', 'Pintura', 'Construção e reformas',
      'Marcenaria', 'Informática', 'Eletrodomésticos', 'Outros serviços'
    )
    limit 8
  ) allowed;

  update public.profiles_private
  set nome = trim(p_nome),
      telefone = v_phone,
      descricao = coalesce(p_descricao, ''),
      categorias = v_categories,
      foto_url = coalesce(p_foto_url, ''),
      cpf_cnpj = v_cpf_cnpj,
      cidade = v_city,
      estado = v_state,
      exibir_telefone = coalesce(p_exibir_telefone, false),
      modo_ativo = coalesce(p_modo_ativo, true),
      notificacoes_email = coalesce(p_notificacoes_email, true),
      oferece_servicos = coalesce(p_oferece_servicos, false)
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
      cidade = v_profile.cidade,
      estado = v_profile.estado,
      exibir_telefone = v_profile.exibir_telefone,
      modo_ativo = v_profile.modo_ativo,
      oferece_servicos = v_profile.oferece_servicos
  where id = v_user;

  return v_profile;
end;
$$;

revoke all on function public.update_own_profile(
  text[], text, text, text, text, boolean, text, boolean, text, boolean, boolean, text
) from public, anon;

grant execute on function public.update_own_profile(
  text[], text, text, text, text, boolean, text, boolean, text, boolean, boolean, text
) to authenticated;

notify pgrst, 'reload schema';
) then
    raise exception 'Cidade ou estado inválido.';
  end if;

  if v_cpf_cnpj is not null and char_length(v_cpf_cnpj) not in (11, 14) then
    raise exception 'CPF/CNPJ inválido.';
  end if;

  select coalesce(array_agg(c), array[]::text[])
    into v_categories
  from (
    select distinct c
    from unnest(coalesce(p_categorias, array[]::text[])) c
    where c in (
      'Elétrica', 'Hidráulica', 'Pintura', 'Construção e reformas',
      'Marcenaria', 'Informática', 'Eletrodomésticos', 'Outros serviços'
    )
    limit 8
  ) allowed;

  update public.profiles_private
  set nome = trim(p_nome),
      telefone = v_phone,
      descricao = coalesce(p_descricao, ''),
      categorias = v_categories,
      foto_url = coalesce(p_foto_url, ''),
      cpf_cnpj = v_cpf_cnpj,
      cidade = v_city,
      estado = v_state,
      exibir_telefone = coalesce(p_exibir_telefone, false),
      modo_ativo = coalesce(p_modo_ativo, true),
      notificacoes_email = coalesce(p_notificacoes_email, true),
      oferece_servicos = coalesce(p_oferece_servicos, false)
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
      cidade = v_profile.cidade,
      estado = v_profile.estado,
      exibir_telefone = v_profile.exibir_telefone,
      modo_ativo = v_profile.modo_ativo,
      oferece_servicos = v_profile.oferece_servicos
  where id = v_user;

  return v_profile;
end;
$$;

revoke all on function public.update_own_profile(
  text[], text, text, text, text, boolean, text, boolean, text, boolean, boolean, text
) from public, anon;

grant execute on function public.update_own_profile(
  text[], text, text, text, text, boolean, text, boolean, text, boolean, boolean, text
) to authenticated;

notify pgrst, 'reload schema';
