import { mapError, unwrap } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import {
  AnneeAcademique, AnneeInput, Matiere, MatiereInput, ProgrammationMatiere, Semestre, SemestreInput,
} from '../models/Referentiel';

type AnneeRow = { id: string; libelle: string; date_debut: string; date_fin: string };
type SemestreRow = {
  id: string; type: Semestre['type']; date_debut: string; date_fin: string; est_en_cours: boolean;
  annee_academique_id: string; annee_academique?: { libelle: string } | null;
};
type MatiereRow = { id: string; code: string; intitule: string; credits: number };
type ProgrammationRow = {
  id: string; matiere_id: string; semestre_id: string; statut: ProgrammationMatiere['statut']; matiere?: MatiereRow | null;
};

const toAnnee = (r: AnneeRow): AnneeAcademique => ({ id: r.id, libelle: r.libelle, dateDebut: r.date_debut, dateFin: r.date_fin });
const toSemestre = (r: SemestreRow): Semestre => ({
  id: r.id, type: r.type, dateDebut: r.date_debut, dateFin: r.date_fin, estEnCours: r.est_en_cours,
  anneeAcademiqueId: r.annee_academique_id, anneeLibelle: r.annee_academique?.libelle,
});
const toMatiere = (r: MatiereRow): Matiere => ({ id: r.id, code: r.code, intitule: r.intitule, credits: r.credits });
const toProgrammation = (r: ProgrammationRow): ProgrammationMatiere => ({
  id: r.id, matiereId: r.matiere_id, semestreId: r.semestre_id, statut: r.statut, matiere: r.matiere ? toMatiere(r.matiere) : undefined,
});

export class AnneeRepository {
  async lister(): Promise<AnneeAcademique[]> {
    const rows = unwrap(await supabase.from('annee_academique').select('id, libelle, date_debut, date_fin').order('date_debut', { ascending: false }));
    return (rows as AnneeRow[]).map(toAnnee);
  }
  async creer(i: AnneeInput): Promise<void> {
    unwrap(await supabase.from('annee_academique').insert({ libelle: i.libelle, date_debut: i.dateDebut, date_fin: i.dateFin }));
  }
  async modifier(id: string, i: AnneeInput): Promise<void> {
    unwrap(await supabase.from('annee_academique').update({ libelle: i.libelle, date_debut: i.dateDebut, date_fin: i.dateFin }).eq('id', id));
  }
}

export class SemestreRepository {
  private static readonly SELECT = 'id, type, date_debut, date_fin, est_en_cours, annee_academique_id, annee_academique(libelle)';

  async lister(anneeId?: string): Promise<Semestre[]> {
    let q = supabase.from('semestre').select(SemestreRepository.SELECT).order('date_debut', { ascending: false });
    if (anneeId) q = q.eq('annee_academique_id', anneeId);
    return (unwrap(await q) as unknown as SemestreRow[]).map(toSemestre);
  }
  async creer(i: SemestreInput): Promise<void> {
    unwrap(await supabase.from('semestre').insert({
      type: i.type, date_debut: i.dateDebut, date_fin: i.dateFin, annee_academique_id: i.anneeAcademiqueId,
    }));
  }
  async modifier(id: string, i: Pick<SemestreInput, 'type' | 'dateDebut' | 'dateFin'>): Promise<void> {
    unwrap(await supabase.from('semestre').update({ type: i.type, date_debut: i.dateDebut, date_fin: i.dateFin }).eq('id', id));
  }
  /** RG-07 : bascule atomique côté serveur — un seul semestre en cours sur toute la plateforme. */
  async definirEnCours(id: string): Promise<void> {
    const { error } = await supabase.rpc('definir_semestre_en_cours', { p_semestre_id: id });
    if (error) throw mapError(error);
  }
  async retirerEnCours(): Promise<void> {
    const { error } = await supabase.rpc('retirer_semestre_en_cours');
    if (error) throw mapError(error);
  }
}

export class MatiereRepository {
  async lister(): Promise<Matiere[]> {
    const rows = unwrap(await supabase.from('matiere').select('id, code, intitule, credits').order('code'));
    return (rows as MatiereRow[]).map(toMatiere);
  }
  async creer(i: MatiereInput): Promise<void> {
    unwrap(await supabase.from('matiere').insert(i));
  }
  async modifier(id: string, i: MatiereInput): Promise<void> {
    unwrap(await supabase.from('matiere').update(i).eq('id', id));
  }
}

export class ProgrammationRepository {
  async listerParSemestre(semestreId: string): Promise<ProgrammationMatiere[]> {
    const rows = unwrap(await supabase
      .from('programmation_matiere')
      .select('id, matiere_id, semestre_id, statut, matiere(id, code, intitule, credits)')
      .eq('semestre_id', semestreId));
    return (rows as unknown as ProgrammationRow[]).map(toProgrammation).sort((a, b) => (a.matiere?.code ?? '').localeCompare(b.matiere?.code ?? ''));
  }
  async programmer(matiereId: string, semestreId: string): Promise<void> {
    const { error } = await supabase.rpc('programmer_matiere', { p_matiere_id: matiereId, p_semestre_id: semestreId });
    if (error) throw mapError(error);
  }
  async retirer(programmationId: string): Promise<void> {
    const { error } = await supabase.rpc('retirer_programmation', { p_programmation_id: programmationId });
    if (error) throw mapError(error);
  }
}

export const anneeRepository = new AnneeRepository();
export const semestreRepository = new SemestreRepository();
export const matiereRepository = new MatiereRepository();
export const programmationRepository = new ProgrammationRepository();
