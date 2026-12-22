import { AppError } from '@/core/errors/AppError';
import { PolitiqueHorsLigne } from '@/core/types/enums';
import { validateDomaine } from '@/modules/referentiel/services/validators';
import { ConfigurationSysteme } from '../models/Configuration';
import { ConfigurationRepository, configurationRepository } from '../repositories/ConfigurationRepository';

export class ConfigurationService {
  constructor(private readonly repo: ConfigurationRepository = configurationRepository) {}

  lire(): Promise<ConfigurationSysteme> {
    return this.repo.lire();
  }

  async enregistrer(config: ConfigurationSysteme, domaine: string, politique: PolitiqueHorsLigne): Promise<void> {
    const message = validateDomaine(domaine);
    if (message) throw new AppError('VALIDATION', message);
    await this.repo.modifier(config.id, domaine.trim().toLowerCase(), politique);
  }
}

export const configurationService = new ConfigurationService();
