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
