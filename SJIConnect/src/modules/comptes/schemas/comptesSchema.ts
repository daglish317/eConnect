import { ImportSchema } from '@/core/import/schema';
import { Role } from '@/core/types/enums';

/** Colonnes de l'import de comptes ; le moteur commun (D3) lit, D1 applique ses règles métier. */
export const comptesSchema = (role: Extract<Role, 'ETUDIANT' | 'COORDONNATEUR'>): ImportSchema => ({
  name: `comptes-${role}`,
  columns: [
    { key: 'email', label: 'email', required: true, aliases: ['e_mail', 'mail', 'courriel'] },
    { key: 'nom', label: 'nom', required: true, aliases: ['nom_complet', 'nom_prenom'] },
    { key: 'matricule', label: 'matricule', required: role === 'ETUDIANT' },
    { key: 'programme', label: 'programme', required: role === 'ETUDIANT', aliases: ['filiere'] },
    { key: 'niveau', label: 'niveau', required: role === 'ETUDIANT' },
  ],
});
