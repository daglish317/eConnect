-- D4 — Vue d'aide à la publication : état de chaque semestre (notes par statut, publication active).
-- security_invoker : les politiques RLS de l'appelant s'appliquent (le coordonnateur lit toutes les notes).
create or replace view public.v_etat_semestre
with (security_invoker = true) as
select
  s.id as semestre_id,
  s.type,
  a.libelle as annee_libelle,
  s.est_en_cours,
  count(n.id) filter (where n.statut = 'VALIDEE') as notes_validees,
  count(n.id) filter (where n.statut = 'EN_VERIFICATION') as notes_en_verification,
  count(n.id) filter (where n.statut = 'BROUILLON') as notes_brouillon,
  p.id as publication_active_id,
  p.date_publication as date_publication_active,
  (select count(*) from public.publication x where x.semestre_id = s.id and x.statut = 'RETIREE') as nombre_retraits
from public.semestre s
join public.annee_academique a on a.id = s.annee_academique_id
left join public.programmation_matiere pm on pm.semestre_id = s.id
left join public.note n on n.programmation_matiere_id = pm.id
left join public.publication p on p.semestre_id = s.id and p.statut = 'ACTIVE'
group by s.id, s.type, a.libelle, s.est_en_cours, p.id, p.date_publication;

revoke all on public.v_etat_semestre from public, anon;
grant select on public.v_etat_semestre to authenticated;
