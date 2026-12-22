import { mapError, unwrap } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { EtatSemestre, Publication } from '../models/Publication';

type EtatRow = {
  semestre_id: string; type: EtatSemestre['type']; annee_libelle: string; est_en_cours: boolean;
  notes_validees: number; notes_en_verification: number; notes_brouillon: number;
  publication_active_id: string | null; date_publication_active: string | null; nombre_retraits: number;
};
type PubRow = {
  id: string; statut: Publication['statut']; date_publication: string; date_retrait: string | null; motif_retrait: string | null;
  semestre_id: string; auteur: { nom: string } | null;
  semestre: { type: string; annee_academique: { libelle: string } | null } | null;
};

export class PublicationRepository {
  async listerEtats(): Promise<EtatSemestre[]> {
    const rows = unwrap(await supabase.from('v_etat_semestre').select('*').order('annee_libelle', { ascending: false }).order('type'));
    return (rows as EtatRow[]).map((r) => ({
      semestreId: r.semestre_id, type: r.type, anneeLibelle: r.annee_libelle, estEnCours: r.est_en_cours,
      notesValidees: Number(r.notes_validees), notesEnVerification: Number(r.notes_en_verification), notesBrouillon: Number(r.notes_brouillon),
      publicationActiveId: r.publication_active_id, datePublicationActive: r.date_publication_active, nombreRetraits: Number(r.nombre_retraits),
    }));
  }

  /** UC-C-25 : historique complet des événements de publication. */
  async listerHistorique(): Promise<Publication[]> {
    const rows = unwrap(await supabase.from('publication')
      .select('id, statut, date_publication, date_retrait, motif_retrait, semestre_id, auteur:auteur_id(nom), semestre:semestre_id(type, annee_academique(libelle))')
      .order('date_publication', { ascending: false }).limit(200));
    return (rows as unknown as PubRow[]).map((r) => ({
      id: r.id, statut: r.statut, datePublication: r.date_publication, dateRetrait: r.date_retrait, motifRetrait: r.motif_retrait,
      semestreId: r.semestre_id, semestreLabel: `${r.semestre?.type ?? ''} ${r.semestre?.annee_academique?.libelle ?? ''}`.trim(),
      auteurNom: r.auteur?.nom ?? '—',
    }));
  }

  async publier(semestreId: string): Promise<void> {
    const { error } = await supabase.rpc('publier_semestre', { p_semestre_id: semestreId });
    if (error) throw mapError(error);
  }

  async retirer(publicationId: string, motif: string): Promise<void> {
    const { error } = await supabase.rpc('retirer_publication', { p_publication_id: publicationId, p_motif: motif });
    if (error) throw mapError(error);
  }
}

export const publicationRepository = new PublicationRepository();
