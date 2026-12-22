import { AppError } from '@/core/errors/AppError';
import { ImportRow, ImportSchema, mapTable } from '@/core/import/schema';
import { PickedFile, readTable } from '@/core/import/tabularFile';
import { FormatFichier } from '@/core/types/enums';
import { LotImportRepository, lotImportRepository } from '../repositories/LotImportRepository';

export interface PreparedImport {
  file: PickedFile;
  format: FormatFichier;
  rows: ImportRow[];
  ignoredColumns: string[];
}

/**
 * Moteur commun d'import CSV/Excel (D3), réutilisé par l'import des comptes (D1) :
 * lecture, contrôle du format et des colonnes, conservation de l'original dans Storage.
 * Les règles métier propres à chaque import restent dans leur propre service.
 */
export class ImportEngine {
  constructor(private readonly lots: LotImportRepository = lotImportRepository) {}

  /** Lit le fichier et vérifie le format ainsi que la présence des colonnes obligatoires. */
  prepare(file: PickedFile, schema: ImportSchema): PreparedImport {
    const { format, table } = readTable(file);
    const mapped = mapTable(table, schema);
    if (mapped.missingColumns.length > 0) {
      throw new AppError('FICHIER_INVALIDE', `Colonnes obligatoires manquantes : ${mapped.missingColumns.join(', ')}.`);
    }
    if (mapped.rows.length === 0) throw new AppError('FICHIER_INVALIDE', 'Le fichier ne contient aucune ligne de données.');
    return { file, format, rows: mapped.rows, ignoredColumns: mapped.ignoredColumns };
  }

  conserverOriginal(utilisateurId: string, file: PickedFile): Promise<string> {
    return this.lots.deposerOriginal(utilisateurId, file);
  }
}

export const importEngine = new ImportEngine();
