import * as XLSX from 'xlsx';
import { AppError } from '../errors/AppError';
import { FormatFichier } from '../types/enums';
import { parseCsv } from './csv';

export const MAX_FILE_BYTES = 10 * 1024 * 1024; // identique à la limite du bucket imports-originaux
export const MAX_DATA_ROWS = 5000;

export type PickedFile = { name: string; mimeType?: string; bytes: ArrayBuffer };

export function detectFormat(fileName: string): FormatFichier | null {
  const ext = fileName.toLowerCase().split('.').pop();
  if (ext === 'csv' || ext === 'txt') return 'CSV';
  if (ext === 'xlsx' || ext === 'xls') return 'EXCEL';
  return null;
}

/** .xlsx = archive ZIP (PK\x03\x04) ; .xls = conteneur OLE (D0 CF 11 E0). SheetJS accepte tout texte : on contrôle donc la signature. */
function hasExcelSignature(bytes: ArrayBuffer): boolean {
  const b = new Uint8Array(bytes.slice(0, 4));
  const zip = b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04;
  const ole = b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0;
  return zip || ole;
}

/** Lit un fichier CSV/Excel en tableau de chaînes (première feuille pour Excel). */
export function readTable(file: PickedFile): { format: FormatFichier; table: string[][] } {
  const format = detectFormat(file.name);
  if (!format) throw new AppError('FICHIER_INVALIDE', 'Format non pris en charge : utilisez un fichier .csv, .xlsx ou .xls.');
  if (file.bytes.byteLength === 0) throw new AppError('FICHIER_INVALIDE', 'Le fichier est vide.');
  if (file.bytes.byteLength > MAX_FILE_BYTES) throw new AppError('FICHIER_INVALIDE', 'Le fichier dépasse la taille maximale de 10 Mo.');

  if (format === 'EXCEL' && !hasExcelSignature(file.bytes)) {
    throw new AppError('FICHIER_INVALIDE', 'Fichier Excel illisible ou corrompu.');
  }
  let table: string[][];
  try {
    if (format === 'CSV') {
      table = parseCsv(new TextDecoder('utf-8').decode(new Uint8Array(file.bytes)));
    } else {
      const wb = XLSX.read(new Uint8Array(file.bytes), { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error('Classeur sans feuille.');
      const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: '', blankrows: false });
      table = raw.map((r) => r.map((c) => String(c ?? '')));
    }
  } catch (e) {
    throw new AppError('FICHIER_INVALIDE', e instanceof Error && format === 'CSV' ? e.message : 'Fichier illisible ou corrompu.', e);
  }
  if (table.length - 1 > MAX_DATA_ROWS) {
    throw new AppError('FICHIER_INVALIDE', `Le fichier dépasse ${MAX_DATA_ROWS} lignes : découpez-le en plusieurs imports.`);
  }
  return { format, table };
}
