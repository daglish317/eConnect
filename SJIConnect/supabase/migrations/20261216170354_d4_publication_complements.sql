-- D4 — compléments sur public.publication
-- 1) Colonnes de traçabilité et de retrait
alter table public.publication
  add column if not exists lot_import_id uuid
    references public.lot_import(id) on delete set null,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists retire_par uuid
    references public.utilisateur(id) on delete set null,
  add column if not exists motif_retrait text;

-- 2) Trigger updated_at (fonction générique réutilisable)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_publication_updated_at on public.publication;
create trigger trg_publication_updated_at
  before update on public.publication
  for each row execute function public.set_updated_at();

-- 3) Règle métier : une publication ne peut être créée/mise à jour
--    que si le lot d'import référencé est VALIDE.
create or replace function public.check_publication_lot_valide()
returns trigger
language plpgsql
as $$
declare
  v_statut public.statut_lot_import;
begin
  if new.lot_import_id is null then
    return new; -- pas de lot référencé : on laisse passer (publication manuelle)
  end if;

  select statut_lot_import into v_statut
  from public.lot_import
  where id = new.lot_import_id;

  if v_statut is null then
    raise exception 'lot_import % introuvable', new.lot_import_id;
  end if;

  if v_statut <> 'VALIDE' then
    raise exception 'publication impossible : lot_import % a le statut % (attendu VALIDE)',
      new.lot_import_id, v_statut;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_publication_check_lot_valide on public.publication;
create trigger trg_publication_check_lot_valide
  before insert or update of lot_import_id on public.publication
  for each row execute function public.check_publication_lot_valide();

-- 4) Règle métier : passage ACTIVE -> RETIREE doit renseigner date_retrait
create or replace function public.check_publication_retrait()
returns trigger
language plpgsql
as $$
begin
  if new.statut = 'RETIREE' and old.statut = 'ACTIVE' then
    if new.date_retrait is null then
      raise exception 'date_retrait obligatoire lors du retrait d''une publication';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_publication_check_retrait on public.publication;
create trigger trg_publication_check_retrait
  before update of statut on public.publication
  for each row execute function public.check_publication_retrait();