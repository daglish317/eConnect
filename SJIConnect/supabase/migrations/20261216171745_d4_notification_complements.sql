create type public.type_notification as enum (
  'PUBLICATION_RESULTATS',
  'RETRAIT_PUBLICATION',
  'AUTRE'
);

alter table public.notification
  alter column type type public.type_notification
  using (
    case
      when type in ('PUBLICATION_RESULTATS','RETRAIT_PUBLICATION','AUTRE')
        then type::public.type_notification
      else 'AUTRE'::public.type_notification
    end
  );

alter table public.notification
  add column if not exists date_lecture timestamptz,
  add column if not exists date_envoi timestamptz,
  add column if not exists statut_envoi public.statut_envoi_notification
    not null default 'EN_ATTENTE';

alter table public.notification
  drop constraint if exists notification_publication_id_fkey;

alter table public.notification
  add constraint notification_publication_id_fkey
    foreign key (publication_id) references public.publication(id)
    on delete set null;

create index if not exists idx_notification_destinataire_non_lue
  on public.notification (destinataire_id)
  where est_lue = false;

create index if not exists idx_notification_date_creation
  on public.notification (date_creation desc);

create index if not exists idx_notification_statut_envoi
  on public.notification (statut_envoi);