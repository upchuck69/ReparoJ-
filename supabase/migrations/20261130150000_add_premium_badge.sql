-- ReparoJá: adiciona o indicador público do selo Premium.
-- O selo permanece desativado até existir cobrança e validação de assinatura.
alter table public.profiles_public
  add column if not exists selo_premium boolean not null default false;

-- Mantém o campo também no perfil privado para compatibilidade com consultas futuras.
alter table public.profiles_private
  add column if not exists selo_premium boolean not null default false;

update public.profiles_public set selo_premium = false where selo_premium is null;
update public.profiles_private set selo_premium = false where selo_premium is null;

notify pgrst, 'reload schema';
