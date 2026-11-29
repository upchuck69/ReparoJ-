-- Completa operações usadas pelo frontend e habilita eventos Realtime.

create or replace function public.update_service_request_details(
  p_request_id uuid,
  p_titulo text,
  p_descricao text,
  p_categoria text,
  p_localidade text,
  p_bairro text,
  p_valor_estimado numeric
)
returns public.service_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_request public.service_requests;
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode = '42501'; end if;
  select * into v_request from public.service_requests where id=p_request_id for update;
  if not found or v_request.cliente_id <> v_user then
    raise exception 'Chamado não encontrado ou acesso negado.' using errcode = '42501';
  end if;
  if v_request.status not in ('ABERTO','EM_NEGOCIACAO') then
    raise exception 'Somente chamados ainda não contratados podem ser editados.';
  end if;
  if char_length(trim(coalesce(p_titulo,''))) not between 5 and 120
     or char_length(trim(coalesce(p_descricao,''))) not between 15 and 2000
     or char_length(trim(coalesce(p_categoria,''))) = 0
     or char_length(trim(coalesce(p_localidade,''))) < 2
     or char_length(trim(coalesce(p_bairro,''))) < 2
     or (p_valor_estimado is not null and p_valor_estimado not between 0 and 1000000) then
    raise exception 'Dados do chamado inválidos.';
  end if;
  update public.service_requests set
    titulo=trim(p_titulo), descricao=trim(p_descricao), categoria=trim(p_categoria),
    localidade=trim(p_localidade), bairro=trim(p_bairro), valor_estimado=p_valor_estimado,
    historico=historico || jsonb_build_array(jsonb_build_object(
      'status',v_request.status,'alteradoPor',v_user,
      'alteradoPorNome',v_request.cliente_nome,
      'observacao','Dados do chamado editados.','em',now()
    ))
  where id=p_request_id returning * into v_request;
  return v_request;
end;
$$;

create or replace function public.respond_to_proposal(p_proposal_id uuid,p_status text)
returns public.proposals
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_proposal public.proposals;
begin
  if v_user is null then raise exception 'Sessão obrigatória.' using errcode = '42501'; end if;
  if p_status not in ('REJEITADA','CANCELADA') then raise exception 'Resposta inválida.'; end if;
  select * into v_proposal from public.proposals where id=p_proposal_id for update;
  if not found then raise exception 'Proposta não encontrada.'; end if;
  if v_proposal.status <> 'PENDENTE' then raise exception 'A proposta não está pendente.'; end if;
  if (p_status='REJEITADA' and v_proposal.cliente_id <> v_user)
     or (p_status='CANCELADA' and v_proposal.prestador_id <> v_user) then
    raise exception 'Ação não autorizada.' using errcode = '42501';
  end if;
  update public.proposals set status=p_status where id=p_proposal_id returning * into v_proposal;
  return v_proposal;
end;
$$;

revoke all on function public.update_service_request_details(uuid,text,text,text,text,text,numeric) from public, anon;
revoke all on function public.respond_to_proposal(uuid,text) from public, anon;
grant execute on function public.update_service_request_details(uuid,text,text,text,text,text,numeric) to authenticated;
grant execute on function public.respond_to_proposal(uuid,text) to authenticated;

-- Permite upsert do contato apenas ao usuário autenticado que é participante do chamado.
drop policy if exists "participants update own contact" on public.request_contacts;
create policy "participants update own contact" on public.request_contacts
for update to authenticated
using (user_id = (select auth.uid()) and exists (
  select 1 from public.service_requests r where r.id=chamado_id
  and (r.cliente_id=(select auth.uid()) or r.prestador_contratado_id=(select auth.uid()))
))
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.service_requests r where r.id=chamado_id
  and (r.cliente_id=(select auth.uid()) or r.prestador_contratado_id=(select auth.uid()))
));

-- Adiciona tabelas à publicação usada pelo Supabase Realtime, sem falhar se já estiverem presentes.
do $$
declare t text;
begin
  foreach t in array array['service_requests','proposals','reviews','request_contacts','profiles_public'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname='supabase_realtime' and schemaname='public' and tablename=t
    ) then
      execute format('alter publication supabase_realtime add table public.%I',t);
    end if;
  end loop;
exception when undefined_object then
  raise notice 'Publicação supabase_realtime não encontrada; habilite-a no painel Supabase.';
end $$;
