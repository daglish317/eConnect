import { unwrap } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { PolitiqueHorsLigne } from '@/core/types/enums';
import { ConfigurationSysteme } from '../models/Configuration';

type Row = {
  id: string; domaine_institutionnel: string; politique_hors_ligne: PolitiqueHorsLigne; date_modification: string;
  modifie_par_utilisateur?: { nom: string } | null;
};

export class ConfigurationRepository {
  async lire(): Promise<ConfigurationSysteme> {
    const row = unwrap(await supabase
      .from('configuration_systeme')
      .select('id, domaine_institutionnel, politique_hors_ligne, date_modification, modifie_par_utilisateur:modifie_par(nom)')
      .limit(1).single()) as unknown as Row;
    return {
      id: row.id, domaineInstitutionnel: row.domaine_institutionnel, politiqueHorsLigne: row.politique_hors_ligne,
      dateModification: row.date_modification, modifieParNom: row.modifie_par_utilisateur?.nom ?? null,
    };
  }

  /** UC-A-09 / UC-A-11 (administrateur). Date et auteur de modification sont posés par la base. */
  async modifier(id: string, domaine: string, politique: PolitiqueHorsLigne): Promise<void> {
    unwrap(await supabase.from('configuration_systeme')
      .update({ domaine_institutionnel: domaine, politique_hors_ligne: politique }).eq('id', id));
  }
}

export const configurationRepository = new ConfigurationRepository();
