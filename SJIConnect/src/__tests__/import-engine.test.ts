import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { chunk } from '@/core/import/chunk';
import { detectDelimiter, parseCsv } from '@/core/import/csv';
import { mapTable, normalizeHeader } from '@/core/import/schema';
import { detectFormat, MAX_DATA_ROWS, readTable } from '@/core/import/tabularFile';
import { NOTES_SCHEMA } from '@/modules/imports/schemas/notesSchema';

const bytes = (s: string): ArrayBuffer => new TextEncoder().encode(s).buffer as ArrayBuffer;

describe('CSV', () => {
  it('détecte le séparateur', () => {
    expect(detectDelimiter('a;b;c')).toBe(';');
    expect(detectDelimiter('a,b,c')).toBe(',');
    expect(detectDelimiter('a\tb\tc')).toBe('\t');
  });
  it('gère guillemets, virgules internes, retours à la ligne, CRLF et BOM', () => {
    const t = parseCsv('\uFEFFa,b\r\n"x,1","he said ""hi"""\r\n"multi\nline",z\r\n');
    expect(t).toEqual([['a', 'b'], ['x,1', 'he said "hi"'], ['multi\nline', 'z']]);
  });
  it('refuse un guillemet non refermé', () => {
    expect(() => parseCsv('a,b\n"oops,1')).toThrow(/guillemet/);
  });
});

describe('mapTable (schéma de notes)', () => {
  const header = 'Matricule;Code Matière;Année;Semestre;Type;Libellé;Note';
  it('associe les colonnes par alias, accents et casse insensibles', () => {
    expect(normalizeHeader('Année Académique')).toBe('annee_academique');
    const table = parseCsv(`${header}\nSJI001;MAT101;2026-2027;S1;EXAMEN;Examen;14,5\n`);
    const r = mapTable(table, NOTES_SCHEMA);
    expect(r.missingColumns).toEqual([]);
    expect(r.rows[0]).toMatchObject({ numero_ligne: 2, matricule: 'SJI001', code_matiere: 'MAT101', annee_academique: '2026-2027', valeur: '14,5' });
  });
  it('signale les colonnes obligatoires manquantes', () => {
    const r = mapTable(parseCsv('matricule;valeur\nSJI001;12'), NOTES_SCHEMA);
    expect(r.missingColumns).toContain('code_matiere');
    expect(r.missingColumns).toContain('semestre');
  });
  it('ignore les lignes vides et conserve la numérotation du fichier source', () => {
    const table = parseCsv(`${header}\nSJI001;MAT101;2026-2027;S1;EXAMEN;E;10\n;;;;;;\nSJI002;MAT101;2026-2027;S1;EXAMEN;E;11\n`);
    expect(mapTable(table, NOTES_SCHEMA).rows.map((x) => x.numero_ligne)).toEqual([2, 4]);
  });
  it('liste les colonnes ignorées', () => {
    const table = parseCsv(`${header};Commentaire\nSJI001;MAT101;2026-2027;S1;EXAMEN;E;10;ok`);
    expect(mapTable(table, NOTES_SCHEMA).ignoredColumns).toEqual(['Commentaire']);
  });
});

describe('lecture de fichiers', () => {
  it('détecte le format par extension', () => {
    expect(detectFormat('notes.CSV')).toBe('CSV');
    expect(detectFormat('notes.xlsx')).toBe('EXCEL');
    expect(detectFormat('notes.pdf')).toBeNull();
  });
  it('refuse formats inconnus, fichiers vides et trop volumineux', () => {
    expect(() => readTable({ name: 'a.pdf', bytes: bytes('x') })).toThrow(/Format non pris en charge/);
    expect(() => readTable({ name: 'a.csv', bytes: new ArrayBuffer(0) })).toThrow(/vide/);
    expect(() => readTable({ name: 'a.csv', bytes: new ArrayBuffer(11 * 1024 * 1024) })).toThrow(/10 Mo/);
  });
  it('refuse un fichier dépassant le nombre de lignes autorisé', () => {
    const csv = 'a\n' + Array.from({ length: MAX_DATA_ROWS + 1 }, () => '1').join('\n');
    expect(() => readTable({ name: 'a.csv', bytes: bytes(csv) })).toThrow(/dépasse/);
  });
  it('lit un classeur Excel (première feuille)', () => {
    const ws = XLSX.utils.aoa_to_sheet([['matricule', 'valeur'], ['SJI001', 12.5]]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Notes');
    const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
    const r = readTable({ name: 'n.xlsx', bytes: out });
    expect(r.format).toBe('EXCEL');
    expect(r.table[0]).toEqual(['matricule', 'valeur']);
    expect(r.table[1][0]).toBe('SJI001');
  });
  it('rejette un classeur corrompu avec un message clair', () => {
    expect(() => readTable({ name: 'n.xlsx', bytes: bytes('pas un excel') })).toThrow(/illisible ou corrompu/);
  });
});

describe('chunk', () => {
  it('découpe par blocs', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 3)).toEqual([]);
    expect(() => chunk([1], 0)).toThrow();
  });
});
