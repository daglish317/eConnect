-- Fonction utilitaire D4 : retourne le rôle de l'utilisateur authentifié.
-- SECURITY DEFINER pour lire public.utilisateur sans exposer la table.
create or replace function public.current_user_role()
returns public.role_utilisateur
language sql
stable
security definer
set search_path = public
as $$
  select u.role
  from public.utilisateur u
  where u.auth_user_id = auth.uid()
  limit 1;
$$;

revoke all on function public.current_user_role() from public;
grant execute on function public.current_user_role() to authenticated;