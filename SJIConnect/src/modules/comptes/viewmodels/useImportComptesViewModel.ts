import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { pickTabularFile } from '@/core/import/pickFile';
import { useProfil } from '@/modules/auth/viewmodels/SessionProvider';
import { PreparedImport } from '@/modules/imports/services/ImportEngine';
import { Role } from '@/core/types/enums';
import { ResultatImportComptes } from '../models/Compte';
import { comptesService } from '../services/ComptesService';

type RoleImportable = Extract<Role, 'ETUDIANT' | 'COORDONNATEUR'>;

/** UC-A-12 : import de comptes (jamais d'administrateur — RG-06). */
export function useImportComptesViewModel() {
  const profil = useProfil();
  const [role, setRole] = useState<RoleImportable>('ETUDIANT');
  const [prepared, setPrepared] = useState<PreparedImport | null>(null);
  const [resultat, setResultat] = useState<ResultatImportComptes | null>(null);
  const pick = useAction();
  const run = useAction();

  const choisirFichier = async () => {
    setResultat(null);
    await pick.run(async () => {
      const file = await pickTabularFile();
      if (file) setPrepared(comptesService.analyserFichier(file, role));
    });
  };
  const changerRole = (r: RoleImportable) => { setRole(r); setPrepared(null); setResultat(null); };
  const importer = async () => {
    if (!prepared) return;
    const r = await run.run(() => comptesService.importer(profil.id, prepared, role));
    if (r) { setResultat(r); setPrepared(null); }
  };

  return {
    role, changerRole, prepared, choisirFichier, importer, annuler: () => setPrepared(null), resultat,
    picking: pick.running, importing: run.running, error: (pick.error ?? run.error)?.message ?? null,
  };
}
