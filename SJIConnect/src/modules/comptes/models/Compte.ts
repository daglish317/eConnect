import { Role, StatutCompte } from '@/core/types/enums';

export interface Compte {
  id: string;
  email: string;
  nom: string;
  role: Role;
  statut: StatutCompte;
  doitChangerMotDePasse: boolean;
  lotCreationId: string | null;
  matricule?: string;
  programme?: string;
  niveau?: string;
}

export type NouveauCompte = {
  email: string; nom: string; role: Role; matricule: string; programme: string; niveau: string;
};

export interface Identifiant { email: string; nom?: string; motDePasseTemporaire: string }

export interface ResultatImportComptes {
  lotId: string; reussies: number; erreurs: number; identifiants: Identifiant[];
}

export type FiltreComptes = { role: Role | 'TOUS'; statut: StatutCompte | 'TOUS'; recherche: string };

export const PAGE_SIZE = 30;
