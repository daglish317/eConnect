alter table public.envoi_notification
  add column if not exists date_envoi_reussie timestamptz,
  add column if not exists tentative_numero integer not null default 1,
  add column if not exists fcm_message_id text;

alter table public.envoi_notification
  add constraint chk_envoi_tentative_positif
    check (tentative_numero >= 1);

alter table public.envoi_notification
  add constraint chk_envoi_reussie_coherente
    check (
      (statut_envoi = 'REUSSI' and date_envoi_reussie is not null)
      or (statut_envoi <> 'REUSSI')
    );

create index if not exists idx_envoi_notification_statut
  on public.envoi_notification (statut_envoi);

create index if not exists idx_envoi_notification_date_tentative
  on public.envoi_notification (date_tentative desc);

