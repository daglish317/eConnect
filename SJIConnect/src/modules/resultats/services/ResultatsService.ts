import { AppError } from '@/core/errors/AppError';
import { mapError } from '@/core/errors/mapError';
import { KeyValueStore } from '@/core/storage/KeyValueStore';
import { ResultatsCharges, SnapshotResultats } from '../models/Resultats';
import { ResultatsRepository, resultatsRepository } from '../repositories/ResultatsRepository';
import { groupResultats } from './groupResultats';

export const cacheKey = (utilisateurId: string): string => `sji:resultats:${utilisateurId}`;

/**
 * Consultation des résultats publiés avec synchronisation et cache hors ligne (UC-E-22 → E-25).
 * Le cache n'existe que si la politique configurée par l'établissement est AUTORISEE ; il est
 * purgé dès qu'une synchronisation constate INTERDITE, et à la déconnexion (aucune donnée d'étudiant
 * ne survit à la session, RG-03).
 */
export class ResultatsService {
  constructor(private readonly repo: ResultatsRepository = resultatsRepository) {}

  private async synchroniser(utilisateurId: string): Promise<SnapshotResultats> {
    const [politique, notes, publications, profilAcademique, semestreCourant] = await Promise.all([
      this.repo.politiqueHorsLigne(), this.repo.notesPubliees(), this.repo.publicationsActives(),
      this.repo.profilAcademique(), this.repo.semestreCourant(),
    ]);
    const snapshot: SnapshotResultats = {
      utilisateurId, synchroniseLe: new Date().toISOString(), politiqueHorsLigne: politique,
      profilAcademique, semestreCourant, semestres: groupResultats(notes, publications),
    };
    if (politique === 'AUTORISEE') await KeyValueStore.set(cacheKey(utilisateurId), snapshot);
    else await KeyValueStore.remove(cacheKey(utilisateurId));
    return snapshot;
  }

  private async lireCache(utilisateurId: string): Promise<SnapshotResultats | null> {
    const cached = await KeyValueStore.get<SnapshotResultats>(cacheKey(utilisateurId));
    // Défense en profondeur : un cache d'un autre utilisateur ou d'une politique interdite n'est jamais servi.
    if (!cached || cached.utilisateurId !== utilisateurId || cached.politiqueHorsLigne !== 'AUTORISEE') return null;
    return cached;
  }

  async charger(utilisateurId: string, enLigne: boolean): Promise<ResultatsCharges> {
    if (enLigne) {
      try {
        return { snapshot: await this.synchroniser(utilisateurId), source: 'RESEAU' };
      } catch (e) {
        const err = mapError(e);
        if (err.code !== 'RESEAU') throw err;
        // réseau défaillant malgré l'indicateur : bascule sur le cache s'il est autorisé
      }
    }
    const cached = await this.lireCache(utilisateurId);
    if (cached) return { snapshot: cached, source: 'CACHE' };
    throw new AppError('CONNEXION_REQUISE', 'Une connexion Internet est nécessaire pour consulter vos résultats (aucune donnée synchronisée disponible hors ligne).');
  }
}

export const resultatsService = new ResultatsService();
