import { useEffect, useState } from 'react';
import { useAction, useAsync } from '@/core/hooks/useAsync';
import { PolitiqueHorsLigne } from '@/core/types/enums';
import { configurationService } from '../services/ConfigurationService';

export function useConfigurationViewModel() {
  const config = useAsync(() => configurationService.lire(), []);
  const [domaine, setDomaine] = useState('');
  const [politique, setPolitique] = useState<PolitiqueHorsLigne>('INTERDITE');
  const [saved, setSaved] = useState(false);
  const action = useAction();

  useEffect(() => {
    if (config.data) {
      setDomaine(config.data.domaineInstitutionnel);
      setPolitique(config.data.politiqueHorsLigne);
    }
  }, [config.data]);

  const save = async () => {
    if (!config.data) return;
    setSaved(false);
    const ok = await action.run(async () => {
      await configurationService.enregistrer(config.data!, domaine, politique);
      return true;
    });
    if (ok) { setSaved(true); await config.reload(); }
  };

  return { config, domaine, setDomaine, politique, setPolitique, save, saving: action.running, error: action.error?.message ?? null, saved };
}
