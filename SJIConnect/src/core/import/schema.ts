import { normalizeText } from '../utils/format';

export type ColumnSpec = { key: string; label: string; required: boolean; aliases?: string[] };
export type ImportSchema = { name: string; columns: ColumnSpec[] };

/** Ligne prête à l'envoi : numéro de ligne dans le fichier source (en-tête = ligne 1) + valeurs par clé canonique. */
export type ImportRow = { numero_ligne: number } & Record<string, string | number>;

export type MappingResult = { missingColumns: string[]; rows: ImportRow[]; ignoredColumns: string[] };

export const normalizeHeader = (h: string): string =>
  normalizeText(h).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/**
 * Associe les colonnes du fichier au schéma (insensible à la casse, aux accents et aux alias),
 * écarte les lignes entièrement vides et numérote chaque ligne par rapport au fichier source.
 */
export function mapTable(table: string[][], schema: ImportSchema): MappingResult {
  if (table.length === 0) return { missingColumns: schema.columns.filter((c) => c.required).map((c) => c.label), rows: [], ignoredColumns: [] };
  const header = table[0].map(normalizeHeader);
  const indexByKey = new Map<string, number>();
  for (const col of schema.columns) {
    const names = [col.key, ...(col.aliases ?? [])].map(normalizeHeader);
    const idx = header.findIndex((h) => names.includes(h));
    if (idx >= 0) indexByKey.set(col.key, idx);
  }
  const missingColumns = schema.columns.filter((c) => c.required && !indexByKey.has(c.key)).map((c) => c.label);
  const used = new Set(indexByKey.values());
  const ignoredColumns = table[0].filter((_, i) => !used.has(i) && table[0][i].trim() !== '');

  const rows: ImportRow[] = [];
  for (let r = 1; r < table.length; r++) {
    const cells = table[r];
    if (cells.every((c) => (c ?? '').trim() === '')) continue;
    const row: ImportRow = { numero_ligne: r + 1 };
    for (const col of schema.columns) {
      const idx = indexByKey.get(col.key);
      row[col.key] = idx === undefined ? '' : (cells[idx] ?? '').toString().trim();
    }
    rows.push(row);
  }
  return { missingColumns, rows, ignoredColumns };
}
