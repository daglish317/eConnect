-- Vérifie que l'email d'un utilisateur respecte le domaine institutionnel.
-- Refuse l'insertion/mise à jour sinon.
create or replace function public.check_utilisateur_domaine()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_email_institutionnel(new.email) then
    raise exception 'Email non institutionnel : % (domaine attendu : %)',
      new.email, public.get_domaine_institutionnel();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_utilisateur_check_domaine on public.utilisateur;
create trigger trg_utilisateur_check_domaine
  before insert or update of email on public.utilisateur
  for each row execute function public.check_utilisateur_domaine();

