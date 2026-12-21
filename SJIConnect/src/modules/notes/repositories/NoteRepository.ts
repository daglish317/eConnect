import { mapError, unwrap } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { TypeEvaluation } from '@/core/types/enums';
import { Note, ResultatLifecycle } from '../models/Note';

type Row = {
  id: string; type_evaluation: Note['typeEvaluation']; libelle_evaluation: string; valeur: number; statut: Note['statut'];
  lot_import_id: string | null; ligne_source: number | null; etudiant_id: string; programmation_matiere_id: string;
  etudiant: { matricule: string; utilisateur: { nom: string } | null } | null;
  programmation_matiere: {
    semestre_id: string;
    matiere: { code: string; intitule: string } | null;
    semestre: { type: Note['semestreType']; annee_academique: { libelle: string } | null } | null;
  } | null;
};

const SELECT = `id, type_evaluation, libelle_evaluation, valeur, statut, lot_import_id, ligne_source, etudiant_id, programmation_matiere_id,
  etudiant:etudiant_id(matricule, utilisateur:utilisateur_id(nom)),
  programmation_matiere:programmation_matiere_id(semestre_id, matiere:matiere_id(code, intitule), semestre:semestre_id(type, annee_academique:annee_academique_id(libelle)))`;

const toNote = (r: Row): Note => ({
  id: r.id, typeEvaluation: r.type_evaluation, libelleEvaluation: r.libelle_evaluation, valeur: Number(r.valeur), statut: r.statut,
  lotImportId: r.lot_import_id, ligneSource: r.ligne_source, etudiantId: r.etudiant_id,
  matricule: r.etudiant?.matricule ?? '', etudiantNom: r.etudiant?.utilisateur?.nom ?? '',
  programmationId: r.programmation_matiere_id, semestreId: r.programmation_matiere?.semestre_id ?? '',
  semestreType: r.programmation_matiere?.semestre?.type ?? 'S1', anneeLibelle: r.programmation_matiere?.semestre?.annee_academique?.libelle ?? '',
  matiereCode: r.programmation_matiere?.matiere?.code ?? '', matiereIntitule: r.programmation_matiere?.matiere?.intitule ?? '',
});

const LIMITE = 1000;

export class NoteRepository {
  async listerParLot(lotId: string): Promise<Note[]> {
    const rows = unwrap(await supabase.from('note').select(SELECT).eq('lot_import_id', lotId)
      .order('ligne_source', { ascending: true, nullsFirst: false }).limit(LIMITE));
    return (rows as unknown as Row[]).map(toNote);
  }

  async listerParSemestre(semestreId: string): Promise<Note[]> {
    const inner = SELECT.replace('programmation_matiere:programmation_matiere_id(', 'programmation_matiere:programmation_matiere_id!inner(');
    const rows = unwrap(await supabase.from('note').select(inner)
      .eq('programmation_matiere.semestre_id', semestreId).limit(LIMITE));
    return (rows as unknown as Row[]).map(toNote).sort((a, b) => a.matricule.localeCompare(b.matricule) || a.matiereCode.localeCompare(b.matiereCode));
  }

  /** UC-C-16 / UC-C-21 : seules les colonnes valeur, libellé et type sont modifiables ; la base impose le cycle. */
  async corriger(id: string, valeur: number, libelle: string, type: TypeEvaluation): Promise<void> {
    unwrap(await supabase.from('note').update({ valeur, libelle_evaluation: libelle, type_evaluation: type }).eq('id', id));
  }

  private async rpcLifecycle(fn: string, args: Record<string, string>): Promise<ResultatLifecycle> {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) throw mapError(error);
    const d = data as { ok: boolean; anomalies?: number; notes?: number };
    return { ok: d.ok, anomalies: d.anomalies ?? 0, notes: d.notes };
  }
  lancerVerification = (lotId: string) => this.rpcLifecycle('lancer_verification_lot', { p_lot_id: lotId });
  validerLot = (lotId: string) => this.rpcLifecycle('valider_lot', { p_lot_id: lotId });
  validerCorrections = (semestreId: string) => this.rpcLifecycle('valider_corrections_semestre', { p_semestre_id: semestreId });

  async rejeterLot(lotId: string): Promise<void> {
    const { error } = await supabase.rpc('rejeter_lot', { p_lot_id: lotId });
    if (error) throw mapError(error);
  }
}

export const noteRepository = new NoteRepository();
