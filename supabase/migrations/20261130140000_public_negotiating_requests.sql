-- ReparoJá: chamados em negociação continuam visíveis para prestadores.
-- A primeira proposta altera o status para EM_NEGOCIACAO.
-- A listagem pública deve continuar exibindo esses chamados enquanto aceitam propostas.

create or replace function public.list_public_service_requests(
  p_limit integer default 8
)
returns table (
  id uuid,
  titulo text,
  categoria text,
  bairro text,
  localidade text,
  valor_estimado numeric,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    r.titulo,
    r.categoria,
    r.bairro,
    r.localidade,
    r.valor_estimado,
    r.created_at
  from public.service_requests as r
  where r.status in ('ABERTO', 'EM_NEGOCIACAO')
  order by r.created_at desc
  limit greatest(1, least(coalesce(p_limit, 8), 12));
$$;

revoke all on function public.list_public_service_requests(integer) from public;
grant execute on function public.list_public_service_requests(integer) to anon, authenticated;

notify pgrst, 'reload schema';
