import { Role, StatutCompte } from '@/core/types/enums';

/** Modèle : compte applicatif (classe Utilisateur du diagramme). Le mot de passe n'est jamais détenu ici. */
export interface ProfilUtilisateur {
  id: string;
  authUserId: string;
  email: string;
  nom: string;
  role: Role;
  statut: StatutCompte;
  doitChangerMotDePasse: boolean;
  preferencePush: boolean;
}

export type RaisonDeconnexion = 'MANUELLE' | 'SESSION_EXPIREE' | 'COMPTE_DESACTIVE' | 'COMPTE_INEXISTANT';

export type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous'; raison?: RaisonDeconnexion }
  | { status: 'authenticated'; profil: ProfilUtilisateur; horsLigne: boolean };
