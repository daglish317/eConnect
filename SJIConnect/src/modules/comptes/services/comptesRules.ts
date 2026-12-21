import { isEmailFormatValid } from '@/modules/auth/services/passwordPolicy';
import { Identifiant, NouveauCompte } from '../models/Compte';

export function validerNouveauCompte(c: NouveauCompte): string | null {
  if (!c.nom.trim()) return 'Le nom est obligatoire.';
  if (!isEmailFormatValid(c.email)) return 'Adresse e-mail invalide.';
  if (c.role === 'ETUDIANT' && !(c.matricule.trim() && c.programme.trim() && c.niveau.trim())) {
    return 'Matricule, programme et niveau sont obligatoires pour un étudiant.';
  }
  return null;
}

/** Export CSV des identifiants temporaires (partage unique à l'administrateur). */
export function identifiantsEnCsv(items: Identifiant[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  return ['email;nom;mot_de_passe_temporaire', ...items.map((i) => [i.email, i.nom ?? '', i.motDePasseTemporaire].map(esc).join(';'))].join('\n');
}
