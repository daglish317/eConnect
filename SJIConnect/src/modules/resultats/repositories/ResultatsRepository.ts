import { unwrap } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { PolitiqueHorsLigne } from '@/core/types/enums';
import { ProfilAcademique, SemestreCourant } from '../models/Resultats';
import { NoteRow, PublicationRow } from './resultatsRows';

/**
 * Lecture des données de l'étudiant connecté. La RLS garantit qu'il ne reçoit que SES notes validées
 * d'un semestre publié (RG-03) ; aucun filtre applicatif n'est nécessaire pour la sécurité.
 */
export class ResultatsRepository {
  async notesPubliees(): Promise<NoteRow[]> {
    const rows = unwrap(await supabase.from('note').select(
      `id, type_evaluation, libelle_evaluation, valeur,
       programmation_matiere:programmation_matiere_id(id, matiere:matiere_id(code, intitule, credits),
         semestre:semestre_id(id, type, est_en_cours, annee_academique:annee_academique_id(id, libelle)))`,
    ).limit(2000));
    return rows as unknown as NoteRow[];
  }

  async publicationsActives(): Promise<PublicationRow[]> {
    return unwrap(await supabase.from('publication').select('semestre_id, date_publication').eq('statut', 'ACTIVE')) as PublicationRow[];
  }

  async profilAcademique(): Promise<ProfilAcademique | null> {
    const row = unwrap(await supabase.from('etudiant').select('matricule, programme, niveau').maybeSingle()) as
      { matricule: string; programme: string; niveau: string } | null;
    return row ? { matricule: row.matricule, programme: row.programme, niveau: row.niveau } : null;
  }

  async semestreCourant(): Promise<SemestreCourant | null> {
    const row = unwrap(await supabase.from('semestre').select('id, type, annee_academique(libelle)').eq('est_en_cours', true).maybeSingle()) as
      { id: string; type: SemestreCourant['type']; annee_academique: { libelle: string } | null } | null;
    return row ? { semestreId: row.id, type: row.type, anneeLibelle: row.annee_academique?.libelle ?? '' } : null;
  }

  async politiqueHorsLigne(): Promise<PolitiqueHorsLigne> {
    const row = unwrap(await supabase.from('configuration_systeme').select('politique_hors_ligne').limit(1).single()) as
      { politique_hors_ligne: PolitiqueHorsLigne };
    return row.politique_hors_ligne;
  }
}

export const resultatsRepository = new ResultatsRepository();
