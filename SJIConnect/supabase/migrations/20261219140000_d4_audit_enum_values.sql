-- D4 (correctif conformité) — Alignement de l'énumération TypeActionAudit sur le
-- diagramme de classes du cahier d'analyse (v1.2).
-- Les valeurs sont ajoutées dans une migration dédiée : une valeur d'enum
-- ajoutée ne peut pas être utilisée dans la même transaction.
alter type public.type_action_audit add value if not exists 'ACTIVATION_COMPTE';
alter type public.type_action_audit add value if not exists 'LANCEMENT_VERIFICATION';
alter type public.type_action_audit add value if not exists 'CREATION_ANNEE_ACADEMIQUE';
alter type public.type_action_audit add value if not exists 'MODIFICATION_ANNEE_ACADEMIQUE';
alter type public.type_action_audit add value if not exists 'CREATION_SEMESTRE';
alter type public.type_action_audit add value if not exists 'MODIFICATION_SEMESTRE';
alter type public.type_action_audit add value if not exists 'CREATION_MATIERE';
alter type public.type_action_audit add value if not exists 'MODIFICATION_MATIERE';
alter type public.type_action_audit add value if not exists 'CREATION_PROGRAMMATION_MATIERE';
alter type public.type_action_audit add value if not exists 'RETRAIT_PROGRAMMATION_MATIERE';
alter type public.type_action_audit add value if not exists 'REPUBLICATION';
alter type public.type_action_audit add value if not exists 'MODIFICATION_CONFIG';
