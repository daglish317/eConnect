import { useState } from 'react';
import { useAction } from '@/core/hooks/useAsync';
import { pickTabularFile } from '@/core/import/pickFile';
import { useProfil } from '@/modules/auth/viewmodels/SessionProvider';
import { importNotesService } from '../services/ImportNotesService';
import { PreparedImport } from '../services/ImportEngine';

export function useImportNotesViewModel() {
  const profil = useProfil();
  const [prepared, setPrepared] = useState<PreparedImport | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [lotId, setLotId] = useState<string | null>(null);
  const pick = useAction();
  const run = useAction();

  const choisirFichier = async () => {
    setLotId(null);
    await pick.run(async () => {
      const file = await pickTabularFile();
      if (file) setPrepared(importNotesService.analyser(file));
    });
  };

  const importer = async () => {
    if (!prepared) return;
    setProgress({ done: 0, total: prepared.rows.length });
    const id = await run.run(() => importNotesService.importer(profil.id, prepared, (done, total) => setProgress({ done, total })));
    if (id) { setLotId(id); setPrepared(null); }
    setProgress(null);
  };

  return {
    prepared, choisirFichier, importer, annuler: () => setPrepared(null), progress, lotId,
    picking: pick.running, importing: run.running, error: (pick.error ?? run.error)?.message ?? null,
  };
}
