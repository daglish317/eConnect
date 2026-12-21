import { moyenneSimple } from '@/core/utils/notes';
import { SemestreResultats, UniteEnseignement } from '../models/Resultats';
import { NoteRow, PublicationRow } from '../repositories/resultatsRows';

/** Regroupe les notes publiées par semestre puis par UE (fonction pure, testée). Tri : semestres récents d'abord. */
export function groupResultats(notes: NoteRow[], publications: PublicationRow[]): SemestreResultats[] {
  const pubBySemestre = new Map(publications.map((p) => [p.semestre_id, p.date_publication]));
  const semestres = new Map<string, SemestreResultats>();
  const ues = new Map<string, UniteEnseignement>();

  for (const n of notes) {
    const pm = n.programmation_matiere;
    const sem = pm?.semestre;
    if (!pm || !sem || !sem.annee_academique || !pm.matiere) continue;
    if (!semestres.has(sem.id)) {
      semestres.set(sem.id, {
        semestreId: sem.id, type: sem.type, anneeId: sem.annee_academique.id, anneeLibelle: sem.annee_academique.libelle,
        estEnCours: sem.est_en_cours, datePublication: pubBySemestre.get(sem.id) ?? null, ues: [],
      });
    }
    let ue = ues.get(pm.id);
    if (!ue) {
      ue = { programmationId: pm.id, code: pm.matiere.code, intitule: pm.matiere.intitule, credits: pm.matiere.credits, notes: [], moyenneIndicative: null };
      ues.set(pm.id, ue);
      semestres.get(sem.id)!.ues.push(ue);
    }
    ue.notes.push({ id: n.id, typeEvaluation: n.type_evaluation, libelle: n.libelle_evaluation, valeur: Number(n.valeur) });
  }
  for (const ue of ues.values()) ue.moyenneIndicative = moyenneSimple(ue.notes.map((x) => x.valeur));
  for (const s of semestres.values()) s.ues.sort((a, b) => a.code.localeCompare(b.code));
  return [...semestres.values()].sort((a, b) => b.anneeLibelle.localeCompare(a.anneeLibelle) || b.type.localeCompare(a.type));
}
