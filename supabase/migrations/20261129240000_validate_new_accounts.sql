-- ReparoJá: exigir dados válidos para novas contas.
-- Impede a criação de perfis fictícios/incompletos pelo trigger de auth.users.
-- Aplicar uma única vez após as migrations anteriores.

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
  if v_nome = '' or char_length(v_nome) < 2 then
    raise exception 'Informe o nome completo para criar a conta.';
  end if;
  if char_length(v_telefone) < 10 or char_length(v_telefone) > 25 then
    raise exception 'Informe um telefone válido com DDD.';
  end if;
  if coalesce(new.raw_user_meta_data ->> 'data_nascimento','') !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'Data de nascimento inválida.';
  end if;
  begin
    v_nascimento := (new.raw_user_meta_data ->> 'data_nascimento')::date;
  exception when others then
    raise exception 'Data de nascimento inválida.';
  end;
  v_idade := extract(year from age(current_date, v_nascimento))::integer;
  if v_idade < 18 or v_idade > 120 then
    raise exception 'É necessário ter pelo menos 18 anos para se cadastrar.';
  end if;
  if v_tipo not in ('CLIENTE','PRESTADOR') then
    raise exception 'Tipo de conta inválido.';
  end if;
  if jsonb_typeof(new.raw_user_meta_data -> 'categorias') = 'array' then
    select coalesce(array_agg(value),array[]::text[]) into v_categorias
    from (
      select value
      from jsonb_array_elements_text(new.raw_user_meta_data -> 'categorias') as x(value)
      where value in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços')
      limit 8
    ) allowed;
  end if;
  if v_tipo = 'CLIENTE' then v_categorias := array[]::text[]; end if;

  insert into public.profiles_private(id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,coalesce(new.email,''),v_telefone,v_nascimento,v_tipo,v_descricao,v_categorias,v_foto);

  insert into public.profiles_public(id,nome,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,v_tipo,v_descricao,v_categorias,v_foto);
  return new;
end;
$$;
