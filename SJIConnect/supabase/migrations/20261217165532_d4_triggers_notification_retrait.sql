create or replace function public.notify_publication_retrait()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_etudiant record;
begin
  -- On ne déclenche que sur le passage ACTIVE -> RETIREE
  if old.statut = 'ACTIVE' and new.statut = 'RETIREE' then

    -- Pour chaque étudiant ayant au moins une note VALIDEE dans le semestre
    for v_etudiant in
      select distinct e.utilisateur_id
      from public.etudiant e
      join public.note n on n.etudiant_id = e.id
      join public.programmation_matiere pm on pm.id = n.programmation_matiere_id
      where pm.semestre_id = new.semestre_id
        and n.statut = 'VALIDEE'
    loop
      insert into public.notification
        (destinataire_id, type, contenu, publication_id, statut_envoi)
      values
        (v_etudiant.utilisateur_id,
         'RETRAIT_PUBLICATION',
         'Les résultats publiés ont été retirés.',
         new.id,
         'EN_ATTENTE');
    end loop;

  end if;

  return new;
end;
$$;

drop trigger if exists trg_publication_notify_retrait on public.publication;
create trigger trg_publication_notify_retrait
  after update of statut on public.publication
  for each row
  execute function public.notify_publication_retrait();

