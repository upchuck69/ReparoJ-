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
