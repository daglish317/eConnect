import { isIsoDate } from '@/core/utils/format';
import { AnneeAcademique, AnneeInput, MatiereInput, Semestre, SemestreInput } from '../models/Referentiel';

export type FieldErrors<T> = Partial<Record<keyof T, string>>;
const hasErrors = (e: object): boolean => Object.keys(e).length > 0;

/** Pré-contrôles côté application (la base reste l'autorité : triggers et contraintes). */
export function validateAnnee(i: AnneeInput): FieldErrors<AnneeInput> | null {
  const e: FieldErrors<AnneeInput> = {};
  if (!i.libelle.trim()) e.libelle = 'Le libellé est obligatoire (ex. 2026-2027).';
  if (!isIsoDate(i.dateDebut)) e.dateDebut = 'Date invalide (format AAAA-MM-JJ).';
  if (!isIsoDate(i.dateFin)) e.dateFin = 'Date invalide (format AAAA-MM-JJ).';
  if (!e.dateDebut && !e.dateFin && i.dateFin <= i.dateDebut) e.dateFin = 'La date de fin doit suivre la date de début.';
  return hasErrors(e) ? e : null;
}

export function validateSemestre(
  i: Pick<SemestreInput, 'type' | 'dateDebut' | 'dateFin'>,
  annee: AnneeAcademique | undefined,
  autres: Semestre[],
  editingId?: string,
): FieldErrors<SemestreInput> | null {
  const e: FieldErrors<SemestreInput> = {};
  if (!isIsoDate(i.dateDebut)) e.dateDebut = 'Date invalide (format AAAA-MM-JJ).';
  if (!isIsoDate(i.dateFin)) e.dateFin = 'Date invalide (format AAAA-MM-JJ).';
  if (!e.dateDebut && !e.dateFin) {
    if (i.dateFin <= i.dateDebut) e.dateFin = 'La date de fin doit suivre la date de début.';
    else if (annee && (i.dateDebut < annee.dateDebut || i.dateFin > annee.dateFin)) {
      e.dateDebut = `Les dates doivent rester dans l'année ${annee.libelle} (${annee.dateDebut} → ${annee.dateFin}).`;
    } else {
      const reste = autres.filter((s) => s.id !== editingId);
      if (reste.some((s) => s.type === i.type)) e.type = `Un semestre ${i.type} existe déjà pour cette année (RG-15).`;
      else if (reste.some((s) => s.dateDebut <= i.dateFin && s.dateFin >= i.dateDebut)) {
        e.dateDebut = 'Les dates chevauchent l\'autre semestre de l\'année.';
      }
    }
  }
  return hasErrors(e) ? e : null;
}

export function validateMatiere(i: { code: string; intitule: string; credits: string }): FieldErrors<{ code: string; intitule: string; credits: string }> | null {
  const e: FieldErrors<{ code: string; intitule: string; credits: string }> = {};
  if (!i.code.trim()) e.code = 'Le code est obligatoire.';
  if (!i.intitule.trim()) e.intitule = 'L\'intitulé est obligatoire.';
  if (!/^\d+$/.test(i.credits.trim()) || Number(i.credits) <= 0) e.credits = 'Les crédits doivent être un entier strictement positif.';
  return hasErrors(e) ? e : null;
}

export const toMatiereInput = (i: { code: string; intitule: string; credits: string }): MatiereInput => ({
  code: i.code.trim().toUpperCase(), intitule: i.intitule.trim(), credits: Number(i.credits),
});

const DOMAIN_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
export function validateDomaine(domaine: string): string | null {
  const d = domaine.trim().toLowerCase();
  if (!d) return 'Le domaine est obligatoire.';
  if (d.includes('@')) return 'Saisissez le domaine seul, sans « @ » (ex. saintjeaningenieur.com).';
  return DOMAIN_RE.test(d) ? null : 'Domaine invalide (ex. saintjeaningenieur.com).';
}
