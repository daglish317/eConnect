import { PolitiqueHorsLigne } from '@/core/types/enums';

export interface ConfigurationSysteme {
  id: string;
  domaineInstitutionnel: string;
  politiqueHorsLigne: PolitiqueHorsLigne;
  dateModification: string;
  modifieParNom?: string | null;
}
