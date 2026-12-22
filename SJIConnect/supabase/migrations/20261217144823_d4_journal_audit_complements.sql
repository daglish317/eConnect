create type public.niveau_audit as enum (
  'INFO',
  'AVERTISSEMENT',
  'CRITIQUE'
);

alter table public.journal_audit
  add column if not exists adresse_ip inet,
  add column if not exists niveau public.niveau_audit
    not null default 'INFO';

create index if not exists idx_journal_audit_date_action
  on public.journal_audit (date_action desc);

create index if not exists idx_journal_audit_cible
  on public.journal_audit (cible_type, cible_id);

create index if not exists idx_journal_audit_type_action
  on public.journal_audit (type_action);

create index if not exists idx_journal_audit_niveau
  on public.journal_audit (niveau);

  