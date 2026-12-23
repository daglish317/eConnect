-- D4 — Publications et notifications internes (correctifs de conformité + RPC).
-- Écarts corrigés par rapport au cahier :
--   * RG-10 : « seules des notes validées peuvent être publiées » n'était pas contrôlé
--             (seul le lot optionnel l'était)                       -> trigger sur les notes du semestre.
--   * Aucune notification créée à la publication                      -> trigger de création.
--   * La republication doit créer un NOUVEL enregistrement (cycle de vie) -> RETIREE -> ACTIVE interdit.
--   * Les publications doivent être créées par le coordonnateur (RG-02) -> RPC, plus d'insert direct.
--   * Notification.titre absent du modèle                            -> colonne ajoutée.
--   * guard_notification_update dépendait de request.jwt.claim.role (non fiable) -> current_user.

alter table public.notification
  add column if not exists titre text not null default 'SJI Connect';

-- ---------------------------------------------------------------------------
-- 1) Règles de publication
-- ---------------------------------------------------------------------------
create or replace function public.check_publication_regles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_validees integer;
  v_non_validees integer;
begin
  if tg_op = 'INSERT' then
    if new.statut <> 'ACTIVE' then
      raise exception 'Une nouvelle publication est créée au statut ACTIVE';
    end if;
    select count(*) filter (where n.statut = 'VALIDEE'),
           count(*) filter (where n.statut in ('BROUILLON', 'EN_VERIFICATION'))
      into v_validees, v_non_validees
    from public.note n
    join public.programmation_matiere pm on pm.id = n.programmation_matiere_id
    where pm.semestre_id = new.semestre_id;
    if v_validees = 0 then
      raise exception 'RG-10 : publication impossible, aucune note validée pour ce semestre';
    end if;
    if v_non_validees > 0 then
      raise exception 'RG-10 : publication impossible, % note(s) du semestre ne sont pas encore validées', v_non_validees;
    end if;
    return new;
  end if;

  -- UPDATE
  if old.statut = 'RETIREE' and new.statut = 'ACTIVE' then
    raise exception 'Une publication retirée ne peut pas être réactivée : créez une nouvelle publication (republication)';
  end if;
  if new.semestre_id <> old.semestre_id or new.auteur_id <> old.auteur_id
     or new.date_publication <> old.date_publication then
    raise exception 'Le semestre, l''auteur et la date d''une publication ne sont pas modifiables';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_publication_regles on public.publication;
create trigger trg_publication_regles
  before insert or update on public.publication
  for each row execute function public.check_publication_regles();

-- Notifications internes : création pour chaque étudiant concerné (compte actif, notes validées).
create or replace function public.creer_notifications_semestre(
  p_publication_id uuid,
  p_semestre_id uuid,
  p_type public.type_notification,
  p_titre text,
  p_contenu text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nb integer;
begin
  insert into public.notification (destinataire_id, type, titre, contenu, publication_id, statut_envoi)
  select distinct e.utilisateur_id, p_type, p_titre, p_contenu, p_publication_id, 'EN_ATTENTE'::public.statut_envoi_notification
  from public.etudiant e
  join public.utilisateur u on u.id = e.utilisateur_id and u.statut = 'ACTIF'
  join public.note n on n.etudiant_id = e.id and n.statut = 'VALIDEE'
  join public.programmation_matiere pm on pm.id = n.programmation_matiere_id
  where pm.semestre_id = p_semestre_id;
  get diagnostics v_nb = row_count;
  return v_nb;
end;
$$;
revoke all on function public.creer_notifications_semestre(uuid, uuid, public.type_notification, text, text) from public, anon, authenticated;

create or replace function public.libelle_semestre(p_semestre_id uuid)
returns text
language sql stable security definer set search_path = public
as $$
  select s.type::text || ' ' || a.libelle
  from public.semestre s join public.annee_academique a on a.id = s.annee_academique_id
  where s.id = p_semestre_id;
$$;
revoke all on function public.libelle_semestre(uuid) from public, anon, authenticated;

create or replace function public.notify_publication_creation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_republication boolean;
  v_libelle text := public.libelle_semestre(new.semestre_id);
begin
  select exists (
    select 1 from public.publication p
    where p.semestre_id = new.semestre_id and p.id <> new.id and p.statut = 'RETIREE'
  ) into v_republication;

  perform public.creer_notifications_semestre(
    new.id, new.semestre_id, 'PUBLICATION_RESULTATS',
    case when v_republication then 'Résultats republiés' else 'Nouveaux résultats publiés' end,
    case when v_republication
      then 'Les résultats du semestre ' || v_libelle || ' ont été republiés après correction.'
      else 'Les résultats du semestre ' || v_libelle || ' sont disponibles.' end);

  if public.current_utilisateur_id() is not null then
    perform public.log_audit(
      case when v_republication then 'REPUBLICATION' else 'PUBLICATION' end::public.type_action_audit,
      'publication', new.id, null,
      jsonb_build_object('semestre', v_libelle)::text);
  end if;
  return new;
end;
$$;
drop trigger if exists trg_publication_notify_creation on public.publication;
create trigger trg_publication_notify_creation
  after insert on public.publication
  for each row execute function public.notify_publication_creation();

-- Retrait : notification + audit (remplace la version D4 initiale, qui n'avait pas de titre).
create or replace function public.notify_publication_retrait()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_libelle text := public.libelle_semestre(new.semestre_id);
begin
  if old.statut = 'ACTIVE' and new.statut = 'RETIREE' then
    perform public.creer_notifications_semestre(
      new.id, new.semestre_id, 'RETRAIT_PUBLICATION', 'Résultats retirés',
      'Les résultats du semestre ' || v_libelle || ' ont été temporairement retirés pour correction.');
    if public.current_utilisateur_id() is not null then
      perform public.log_audit('RETRAIT_PUBLICATION', 'publication', new.id, 'ACTIVE', 'RETIREE',
        'AVERTISSEMENT', public.current_utilisateur_id());
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2) RLS et privilèges : les publications ne s'écrivent que par RPC (coordonnateur)
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.publication from authenticated;
drop policy if exists publication_insert on public.publication;
create policy publication_insert on public.publication for insert to authenticated with check (false);
drop policy if exists publication_update on public.publication;
create policy publication_update on public.publication for update to authenticated using (false);

create or replace function public.publier_semestre(p_semestre_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  perform public.exiger_role(array['COORDONNATEUR']::public.role_utilisateur[]);
  if not exists (select 1 from public.semestre where id = p_semestre_id) then
    raise exception 'Semestre introuvable';
  end if;
  if exists (select 1 from public.publication where semestre_id = p_semestre_id and statut = 'ACTIVE') then
    raise exception 'RG-09 : ce semestre possède déjà une publication active';
  end if;
  insert into public.publication (semestre_id, auteur_id)
  values (p_semestre_id, public.current_utilisateur_id())
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.publier_semestre(uuid) from public, anon;
grant execute on function public.publier_semestre(uuid) to authenticated;

create or replace function public.retirer_publication(p_publication_id uuid, p_motif text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.exiger_role(array['COORDONNATEUR']::public.role_utilisateur[]);
  update public.publication
     set statut = 'RETIREE', date_retrait = now(),
         retire_par = public.current_utilisateur_id(), motif_retrait = nullif(btrim(p_motif), '')
   where id = p_publication_id and statut = 'ACTIVE';
  if not found then
    raise exception 'Publication introuvable ou déjà retirée';
  end if;
end;
$$;
revoke all on function public.retirer_publication(uuid, text) from public, anon;
grant execute on function public.retirer_publication(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 3) Notifications : garde de colonnes fiable + date de lecture automatique
-- ---------------------------------------------------------------------------
create or replace function public.guard_notification_update()
returns trigger
language plpgsql
as $$
begin
  if new.destinataire_id <> old.destinataire_id
     or new.type <> old.type
     or new.titre <> old.titre
     or new.contenu <> old.contenu
     or new.publication_id is distinct from old.publication_id
     or new.date_creation <> old.date_creation
     or new.date_envoi is distinct from old.date_envoi
     or new.statut_envoi <> old.statut_envoi then
    raise exception 'Modification interdite sur notification (seuls est_lue et date_lecture sont modifiables par le destinataire)';
  end if;
  if old.est_lue and not new.est_lue then
    raise exception 'Une notification lue ne peut pas être remise à non lue';
  end if;
  if new.est_lue and new.date_lecture is null then
    new.date_lecture := coalesce(old.date_lecture, now());
  end if;
  return new;
end;
$$;
drop trigger if exists trg_notification_guard_update on public.notification;
-- Le rôle PostgREST de l'utilisateur est `authenticated` ; les fonctions SECURITY DEFINER
-- (worker d'envoi) s'exécutent sous le propriétaire et ne sont pas bridées.
create trigger trg_notification_guard_update
  before update on public.notification
  for each row
  when (current_user = 'authenticated')
  execute function public.guard_notification_update();

revoke update on public.notification from authenticated;
grant update (est_lue, date_lecture) on public.notification to authenticated;
revoke insert, delete on public.notification from authenticated;
