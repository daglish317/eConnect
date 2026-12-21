import { AppError } from '@/core/errors/AppError';
import { EtatSemestre, Publication } from '../models/Publication';
import { PublicationRepository, publicationRepository } from '../repositories/PublicationRepository';
import { raisonNonPubliable } from './publicationRules';

export class PublicationService {
  constructor(private readonly repo: PublicationRepository = publicationRepository) {}

  listerEtats = (): Promise<EtatSemestre[]> => this.repo.listerEtats();
  listerHistorique = (): Promise<Publication[]> => this.repo.listerHistorique();

  async publier(etat: EtatSemestre): Promise<void> {
    const raison = raisonNonPubliable(etat);
    if (raison) throw new AppError('REGLE_METIER', raison);
    await this.repo.publier(etat.semestreId);
  }

  async retirer(etat: EtatSemestre, motif: string): Promise<void> {
    if (!etat.publicationActiveId) throw new AppError('REGLE_METIER', 'Aucune publication active à retirer.');
    if (motif.trim().length < 3) throw new AppError('VALIDATION', 'Indiquez le motif du retrait.');
    await this.repo.retirer(etat.publicationActiveId, motif.trim());
  }
}

export const publicationService = new PublicationService();
