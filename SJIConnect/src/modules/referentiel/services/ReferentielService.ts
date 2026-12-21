import { AppError } from '@/core/errors/AppError';
import { AnneeAcademique, AnneeInput, Matiere, Semestre, SemestreInput } from '../models/Referentiel';
import {
  anneeRepository, AnneeRepository, matiereRepository, MatiereRepository, programmationRepository,
  ProgrammationRepository, semestreRepository, SemestreRepository,
} from '../repositories/ReferentielRepositories';
import { FieldErrors, toMatiereInput, validateAnnee, validateMatiere, validateSemestre } from './validators';

export class ValidationFailure extends AppError {
  constructor(public readonly fields: Record<string, string>) {
    super('VALIDATION', Object.values(fields)[0] ?? 'Saisie invalide.');
  }
}
const fail = (e: FieldErrors<any> | null): void => { if (e) throw new ValidationFailure(e as Record<string, string>); };

/** Règles métier du référentiel académique (UC-C-04, C-05, C-06). */
export class ReferentielService {
  constructor(
    private readonly annees: AnneeRepository = anneeRepository,
    private readonly semestres: SemestreRepository = semestreRepository,
    private readonly matieres: MatiereRepository = matiereRepository,
    private readonly programmations: ProgrammationRepository = programmationRepository,
  ) {}

  listAnnees = () => this.annees.lister();
  listSemestres = (anneeId?: string) => this.semestres.lister(anneeId);
  listMatieres = () => this.matieres.lister();
  listProgrammations = (semestreId: string) => this.programmations.listerParSemestre(semestreId);

  async enregistrerAnnee(input: AnneeInput, id?: string): Promise<void> {
    fail(validateAnnee(input));
    if (id) await this.annees.modifier(id, { ...input, libelle: input.libelle.trim() });
    else await this.annees.creer({ ...input, libelle: input.libelle.trim() });
  }

  async enregistrerSemestre(input: SemestreInput, annee: AnneeAcademique | undefined, existants: Semestre[], id?: string): Promise<void> {
    fail(validateSemestre(input, annee, existants, id));
    if (id) await this.semestres.modifier(id, input);
    else await this.semestres.creer(input);
  }

  definirSemestreEnCours = (id: string) => this.semestres.definirEnCours(id);
  retirerSemestreEnCours = () => this.semestres.retirerEnCours();

  async enregistrerMatiere(input: { code: string; intitule: string; credits: string }, id?: string): Promise<void> {
    fail(validateMatiere(input));
    const data = toMatiereInput(input);
    if (id) await this.matieres.modifier(id, data);
    else await this.matieres.creer(data);
  }

  programmer = (matiere: Matiere, semestreId: string) => this.programmations.programmer(matiere.id, semestreId);
  retirerProgrammation = (id: string) => this.programmations.retirer(id);
}

export const referentielService = new ReferentielService();
