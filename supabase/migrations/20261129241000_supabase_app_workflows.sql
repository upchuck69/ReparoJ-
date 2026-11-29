-- ReparoJá: completa migração dos fluxos para Supabase.
-- Aplicar depois das migrations anteriores.
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_nome text := left(trim(coalesce(new.raw_user_meta_data ->> 'nome',new.raw_user_meta_data ->> 'full_name',new.raw_user_meta_data ->> 'name','')),100);
  v_telefone text := left(trim(coalesce(new.raw_user_meta_data ->> 'telefone','')),25);
  v_nascimento date;
  v_tipo text := coalesce(new.raw_user_meta_data ->> 'tipo','CLIENTE');
  v_descricao text := left(trim(coalesce(new.raw_user_meta_data ->> 'descricao','')),1000);
  v_categorias text[] := array[]::text[];
  v_foto text := left(coalesce(new.raw_user_meta_data ->> 'foto_url',new.raw_user_meta_data ->> 'avatar_url',''),2048);
begin
  -- OAuth cria primeiro a identidade; o perfil é concluído na tela /completar-perfil.
  if v_nome='' or v_telefone='' or coalesce(new.raw_user_meta_data ->> 'data_nascimento','') !~ '^\d{4}-\d{2}-\d{2}$' then return new; end if;
  v_nascimento := (new.raw_user_meta_data ->> 'data_nascimento')::date;
  if v_nascimento > current_date - interval '18 years' or v_nascimento < current_date - interval '120 years' then
    raise exception 'É necessário ter entre 18 e 120 anos para criar uma conta.';
  end if;
  if v_tipo not in ('CLIENTE','PRESTADOR') then raise exception 'Tipo de conta inválido.'; end if;
  if jsonb_typeof(new.raw_user_meta_data -> 'categorias')='array' then
    select coalesce(array_agg(value),array[]::text[]) into v_categorias
    from jsonb_array_elements_text(new.raw_user_meta_data -> 'categorias') as x(value)
    where value in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços');
  end if;
  insert into public.profiles_private(id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,coalesce(new.email,''),v_telefone,v_nascimento,v_tipo,v_descricao,v_categorias,v_foto)
  on conflict(id) do nothing;
  insert into public.profiles_public(id,nome,tipo,descricao,categorias,foto_url)
  values(new.id,v_nome,v_tipo,v_descricao,v_categorias,v_foto)
  on conflict(id) do nothing;
  return new;
end $$;

create or replace function public.create_own_profile(
 p_nome text,p_telefone text,p_data_nascimento date,p_tipo text,
 p_descricao text default '',p_categorias text[] default '{}',p_foto_url text default ''
) returns public.profiles_private
language plpgsql security definer set search_path = '' as $$
declare v_user uuid:=auth.uid(); v_email text; v_private public.profiles_private; v_cats text[];
begin
 if v_user is null then raise exception 'Sessão obrigatória.' using errcode='42501'; end if;
 if char_length(trim(coalesce(p_nome,'')))<2 or char_length(trim(p_nome))>100 then raise exception 'Nome inválido.'; end if;
 if char_length(regexp_replace(coalesce(p_telefone,''),'\D','','g')) not between 10 and 13 then raise exception 'Telefone inválido.'; end if;
 if p_data_nascimento is null or p_data_nascimento>current_date-interval '18 years' or p_data_nascimento<current_date-interval '120 years' then raise exception 'É necessário ter entre 18 e 120 anos.'; end if;
 if p_tipo not in ('CLIENTE','PRESTADOR') then raise exception 'Tipo de conta inválido.'; end if;
 if exists(select 1 from public.profiles_private where id=v_user) then raise exception 'Perfil já cadastrado.'; end if;
 select email into v_email from auth.users where id=v_user;
 select coalesce(array_agg(c),array[]::text[]) into v_cats from (select distinct c from unnest(coalesce(p_categorias,'{}')) c where c in ('Elétrica','Hidráulica','Pintura','Construção e reformas','Marcenaria','Informática','Eletrodomésticos','Outros serviços') limit 8) allowed;
 insert into public.profiles_private(id,nome,email,telefone,data_nascimento,tipo,descricao,categorias,foto_url)
 values(v_user,trim(p_nome),coalesce(v_email,''),trim(p_telefone),p_data_nascimento,p_tipo,left(coalesce(p_descricao,''),1000),v_cats,left(coalesce(p_foto_url,''),2048))
 returning * into v_private;
 insert into public.profiles_public(id,nome,tipo,descricao,categorias,foto_url)
 values(v_user,v_private.nome,v_private.tipo,v_private.descricao,v_private.categorias,v_private.foto_url);
 return v_private;
end $$;
revoke all on function public.create_own_profile(text,text,date,text,text,text[],text) from public,anon;
grant execute on function public.create_own_profile(text,text,date,text,text,text[],text) to authenticated;

create or replace function public.update_service_request_details(
 p_request_id uuid,p_titulo text,p_descricao text,p_categoria text,p_localidade text,p_bairro text,p_valor_estimado numeric
) returns public.service_requests
language plpgsql security definer set search_path = '' as $$
declare v_user uuid:=auth.uid(); v_row public.service_requests;
begin
 if v_user is null then raise exception 'Sessão obrigatória.' using errcode='42501'; end if;
 if char_length(trim(p_titulo)) not between 5 and 120 or char_length(trim(p_descricao)) not between 15 and 2000 then raise exception 'Título ou descrição inválidos.'; end if;
 update public.service_requests set titulo=trim(p_titulo),descricao=trim(p_descricao),categoria=p_categoria,localidade=trim(p_localidade),bairro=trim(p_bairro),valor_estimado=p_valor_estimado
 where id=p_request_id and cliente_id=v_user and status in ('ABERTO','EM_NEGOCIACAO') returning * into v_row;
 if not found then raise exception 'Chamado não encontrado ou não pode mais ser editado.'; end if;
 return v_row;
end $$;
revoke all on function public.update_service_request_details(uuid,text,text,text,text,text,numeric) from public,anon;
grant execute on function public.update_service_request_details(uuid,text,text,text,text,text,numeric) to authenticated;

create or replace function public.respond_to_proposal(p_proposal_id uuid,p_status text)
returns public.proposals language plpgsql security definer set search_path = '' as $$
declare v_user uuid:=auth.uid(); v_row public.proposals;
begin
 if v_user is null then raise exception 'Sessão obrigatória.' using errcode='42501'; end if;
 if p_status not in ('REJEITADA','CANCELADA') then raise exception 'Resposta inválida.'; end if;
 update public.proposals set status=p_status
 where id=p_proposal_id and status='PENDENTE'
 and ((p_status='REJEITADA' and cliente_id=v_user) or (p_status='CANCELADA' and prestador_id=v_user))
 returning * into v_row;
 if not found then raise exception 'Proposta não encontrada ou ação não permitida.' using errcode='42501'; end if;
 return v_row;
end $$;
revoke all on function public.respond_to_proposal(uuid,text) from public,anon;
grant execute on function public.respond_to_proposal(uuid,text) to authenticated;

-- Cada proposta leva o chamado de ABERTO para EM_NEGOCIACAO.
create or replace function public.on_new_proposal()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 update public.service_requests set status='EM_NEGOCIACAO',
 historico=historico||jsonb_build_array(jsonb_build_object('status','EM_NEGOCIACAO','alteradoPor',new.prestador_id,'alteradoPorNome',new.prestador_nome,'observacao','Proposta recebida; chamado em negociação.','em',now()))
 where id=new.chamado_id and status='ABERTO';
 return new;
end $$;
drop trigger if exists proposal_updates_request on public.proposals;
create trigger proposal_updates_request after insert on public.proposals for each row execute function public.on_new_proposal();

-- Habilita eventos em tempo real para as tabelas usadas pela interface.
do $$
declare t text;
begin
 foreach t in array array['profiles_private','profiles_public','service_requests','proposals','reviews','request_contacts'] loop
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
   execute format('alter publication supabase_realtime add table public.%I',t);
  end if;
 end loop;
end $$;


-- Restringe a criação de chamados a contas de cliente.
create or replace function public.validate_new_service_request()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_profile public.profiles_private;
begin
 if new.cliente_id <> auth.uid() then raise exception 'Cliente inválido.' using errcode='42501'; end if;
 select * into v_profile from public.profiles_private where id=new.cliente_id;
 if not found or v_profile.tipo <> 'CLIENTE' then raise exception 'Somente contas CLIENTE podem publicar chamados.' using errcode='42501'; end if;
 return new;
end $$;
drop trigger if exists validate_new_service_request on public.service_requests;
create trigger validate_new_service_request before insert on public.service_requests for each row execute function public.validate_new_service_request();

-- Permite que o titular atualize apenas o próprio contato compartilhado no chamado.
drop policy if exists "user updates own shared contact" on public.request_contacts;
create policy "user updates own shared contact" on public.request_contacts for update to authenticated
using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

-- A contratação compartilha os dados de contato do cliente com o prestador escolhido.
create or replace function public.accept_proposal(p_proposal_id uuid)
returns public.service_requests language plpgsql security definer set search_path = '' as $$
declare v_user uuid:=auth.uid(); v_proposal public.proposals; v_request public.service_requests; v_phone text; v_name text;
begin
 if v_user is null then raise exception 'Sessão obrigatória.' using errcode='42501'; end if;
 select * into v_proposal from public.proposals where id=p_proposal_id for update;
 if not found then raise exception 'Proposta não encontrada.'; end if;
 if v_proposal.cliente_id<>v_user then raise exception 'Somente o cliente pode aceitar.' using errcode='42501'; end if;
 if v_proposal.status<>'PENDENTE' then raise exception 'Proposta não está pendente.'; end if;
 select * into v_request from public.service_requests where id=v_proposal.chamado_id for update;
 if not found or v_request.status not in ('ABERTO','EM_NEGOCIACAO') then raise exception 'Chamado não está disponível para contratação.'; end if;
 update public.service_requests set status='CONTRATADO',prestador_contratado_id=v_proposal.prestador_id,prestador_contratado_nome=v_proposal.prestador_nome,proposta_aceita_id=v_proposal.id,valor_contratado=v_proposal.valor,
 historico=historico||jsonb_build_array(jsonb_build_object('status','CONTRATADO','alteradoPor',v_user,'alteradoPorNome',v_request.cliente_nome,'observacao','Proposta aceita.','em',now()))
 where id=v_request.id returning * into v_request;
 update public.proposals set status=case when id=v_proposal.id then 'ACEITA' else 'REJEITADA' end where chamado_id=v_request.id and status='PENDENTE';
 select nome,telefone into v_name,v_phone from public.profiles_private where id=v_user;
 insert into public.request_contacts(chamado_id,user_id,nome,telefone) values(v_request.id,v_user,v_name,v_phone)
 on conflict(chamado_id,user_id) do update set nome=excluded.nome,telefone=excluded.telefone;
 return v_request;
end $$;
revoke all on function public.accept_proposal(uuid) from public,anon;
grant execute on function public.accept_proposal(uuid) to authenticated;
