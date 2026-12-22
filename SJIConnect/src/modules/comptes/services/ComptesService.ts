import { AppError } from '@/core/errors/AppError';
import { PickedFile } from '@/core/import/tabularFile';
import { Role } from '@/core/types/enums';
import { importEngine, ImportEngine, PreparedImport } from '@/modules/imports/services/ImportEngine';
import { isEmailFormatValid } from '@/modules/auth/services/passwordPolicy';
import { validerNouveauCompte } from './comptesRules';
import { Compte, FiltreComptes, Identifiant, NouveauCompte, ResultatImportComptes } from '../models/Compte';
import { comptesSchema } from '../schemas/comptesSchema';
import { ComptesRepository, comptesRepository, StatistiquesComptes } from '../repositories/ComptesRepository';

/** Gestion des comptes (UC-A-04 → A-08, A-12, A-15) — règles métier D1, moteur d'import fourni par D3. */
export class ComptesService {
  constructor(
    private readonly repo: ComptesRepository = comptesRepository,
    private readonly engine: ImportEngine = importEngine,
  ) {}

  lister = (f: FiltreComptes, page: number) => this.repo.lister(f, page);
  obtenir = (id: string) => this.repo.obtenir(id);
  statistiques = (): Promise<StatistiquesComptes> => this.repo.statistiques();

  async creer(c: NouveauCompte): Promise<Identifiant> {
    const message = validerNouveauCompte(c);
    if (message) throw new AppError('VALIDATION', message);
    const r = await this.repo.creer({ ...c, email: c.email.trim().toLowerCase() });
    return { email: r.email, nom: c.nom, motDePasseTemporaire: r.motDePasseTemporaire };
  }

  async modifier(compte: Compte, patch: { nom: string; email: string; matricule?: string; programme?: string; niveau?: string }): Promise<void> {
    if (!patch.nom.trim()) throw new AppError('VALIDATION', 'Le nom est obligatoire.');
    if (!isEmailFormatValid(patch.email)) throw new AppError('VALIDATION', 'Adresse e-mail invalide.');
    await this.repo.modifier(compte.id, patch);
  }

  /** RG-05 est garantie par la base ; le message métier est remonté tel quel. */
  basculerStatut(compte: Compte): Promise<unknown> {
    return this.repo.definirStatut(compte.id, compte.statut === 'ACTIF' ? 'DESACTIVE' : 'ACTIF');
  }

  async reinitialiser(compte: Compte): Promise<Identifiant> {
    const r = await this.repo.reinitialiserMotDePasse(compte.id);
    return { email: compte.email, nom: compte.nom, motDePasseTemporaire: r.motDePasseTemporaire };
  }

  analyserFichier(file: PickedFile, role: Extract<Role, 'ETUDIANT' | 'COORDONNATEUR'>): PreparedImport {
    return this.engine.prepare(file, comptesSchema(role));
  }

  async importer(utilisateurId: string, prepared: PreparedImport, role: Extract<Role, 'ETUDIANT' | 'COORDONNATEUR'>): Promise<ResultatImportComptes> {
    const chemin = await this.engine.conserverOriginal(utilisateurId, prepared.file);
    return this.repo.importer({
      role_cible: role, nom_fichier: prepared.file.name, chemin_fichier: chemin, format: prepared.format, lignes: prepared.rows,
    });
  }
}

export const comptesService = new ComptesService();
