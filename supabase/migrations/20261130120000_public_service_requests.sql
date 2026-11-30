-- Lista pública segura de chamados: expõe apenas campos necessários ao anúncio.
-- Não retorna nome, telefone, e-mail, identificador do cliente ou histórico.
create or replace function public.list_public_service_requests(p_limit integer default 8)
returns table (id uuid, titulo text, categoria text, bairro text, localidade text, valor_estimado numeric, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.titulo, r.categoria, r.bairro, r.localidade, r.valor_estimado, r.created_at
  from public.service_requests as r
  where r.status = 'ABERTO'
  order by r.created_at desc
  limit greatest(1, least(coalesce(p_limit, 8), 12));
$$;
revoke all on function public.list_public_service_requests(integer) from public;
grant execute on function public.list_public_service_requests(integer) to anon, authenticated;
