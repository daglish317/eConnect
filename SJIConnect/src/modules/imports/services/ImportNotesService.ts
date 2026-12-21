import { PickedFile } from '@/core/import/tabularFile';
import { ImportRow } from '@/core/import/schema';
import { LigneErreurImport, LotImport } from '../models/Import';
import { LotImportRepository, lotImportRepository } from '../repositories/LotImportRepository';
import { NOTES_SCHEMA } from '../schemas/notesSchema';
import { chunk } from '@/core/import/chunk';
import { ImportEngine, importEngine, PreparedImport } from './ImportEngine';

/** Import des notes (UC-C-07 → C-14) : le contrôle métier fin est exécuté côté serveur (RPC importer_lignes_notes). */
export class ImportNotesService {
  constructor(
    private readonly engine: ImportEngine = importEngine,
    private readonly lots: LotImportRepository = lotImportRepository,
  ) {}

  analyser(file: PickedFile): PreparedImport {
    return this.engine.prepare(file, NOTES_SCHEMA);
  }

  async importer(utilisateurId: string, prepared: PreparedImport, onProgress?: (done: number, total: number) => void): Promise<string> {
    const chemin = await this.engine.conserverOriginal(utilisateurId, prepared.file);
    const lotId = await this.lots.creerLot({
      type: 'NOTES', roleCible: null, nomFichier: prepared.file.name, chemin, format: prepared.format, nombreLignes: prepared.rows.length,
    });
    const blocs: ImportRow[][] = chunk(prepared.rows);
    let done = 0;
    for (let i = 0; i < blocs.length; i++) {
      await this.lots.envoyerLignesNotes(lotId, blocs[i], i === blocs.length - 1);
      done += blocs[i].length;
      onProgress?.(done, prepared.rows.length);
    }
    return lotId;
  }

  listerLots = (): Promise<LotImport[]> => this.lots.lister('NOTES');
  obtenirLot = (id: string): Promise<LotImport> => this.lots.obtenir(id);
  listerErreurs = (lotId: string): Promise<LigneErreurImport[]> => this.lots.listerErreurs(lotId);
}

export const importNotesService = new ImportNotesService();
