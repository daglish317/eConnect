-- Retourne le domaine institutionnel configuré (ligne singleton).
-- SECURITY DEFINER pour lire configuration_systeme indépendamment des RLS.
create or replace function public.get_domaine_institutionnel()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select domaine_institutionnel
  from public.configuration_systeme
  limit 1;
$$;

revoke all on function public.get_domaine_institutionnel() from public;
grant execute on function public.get_domaine_institutionnel() to authenticated;

-- Vérifie que l'email est exactement au format <local>@<domaine institutionnel>.
-- Refuse les sous-domaines et les emails avec plusieurs '@'.
-- Insensible à la casse.
create or replace function public.is_email_institutionnel(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    p_email is not null
    and position('@' in p_email) > 0
    and (length(p_email) - length(replace(p_email, '@', ''))) = 1
    and lower(split_part(p_email, '@', 2)) = lower(public.get_domaine_institutionnel());
$$;

revoke all on function public.is_email_institutionnel(text) from public;
grant execute on function public.is_email_institutionnel(text) to authenticated;
grant execute on function public.is_email_institutionnel(text) to service_role;