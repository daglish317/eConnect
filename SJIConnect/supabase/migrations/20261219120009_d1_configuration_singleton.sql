-- Contrainte singleton : une seule ligne possible dans configuration_systeme,
-- avec un id fixe.
alter table public.configuration_systeme
  drop constraint if exists chk_configuration_systeme_singleton;

alter table public.configuration_systeme
  add constraint chk_configuration_systeme_singleton
    check (id = '00000000-0000-0000-0000-000000000001'::uuid);

create or replace function public.set_configuration_date_modification()
returns trigger
language plpgsql
as $$
begin
  new.date_modification = now();
  return new;
end;
$$;

drop trigger if exists trg_configuration_systeme_date_modification
  on public.configuration_systeme;

create trigger trg_configuration_systeme_date_modification
  before update on public.configuration_systeme
  for each row execute function public.set_configuration_date_modification();

-- Ligne initiale de configuration (singleton).
-- À adapter : domaine institutionnel réel de SJI.
insert into public.configuration_systeme (id, domaine_institutionnel, politique_hors_ligne)
values ('00000000-0000-0000-0000-000000000001', 'saintjeaningenieur.org', 'INTERDITE')
on conflict (id) do nothing;
