-- Domaine institutionnel officiel de Saint Jean Ingénieur.
-- Insère la configuration si elle manque, sinon ne change que le domaine.
insert into public.configuration_systeme (id, domaine_institutionnel, politique_hors_ligne)
values ('00000000-0000-0000-0000-000000000001', 'saintjeaningenieur.org', 'INTERDITE')
on conflict (id) do update
set domaine_institutionnel = excluded.domaine_institutionnel;
