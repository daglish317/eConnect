const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export const formatDate = (iso?: string | null): string => (iso ? dateFmt.format(new Date(iso)) : '—');
export const formatDateTime = (iso?: string | null): string => (iso ? dateTimeFmt.format(new Date(iso)) : '—');
export const formatNote = (v: number): string => v.toFixed(2).replace('.', ',');

/** Valide une date au format AAAA-MM-JJ et l'existence réelle du jour. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export const normalizeText = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
