export const NOTE_MIN = 0;
export const NOTE_MAX = 20;

/** Convertit une saisie (« 14,5 » ou « 14.5 ») en note valide 0–20, sinon null (miroir de la règle SQL). */
export function parseNote(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(s)) return null;
  const v = Number(s);
  return v >= NOTE_MIN && v <= NOTE_MAX ? v : null;
}

/** Moyenne simple indicative (aucun coefficient n'est défini dans le cahier). */
export function moyenneSimple(valeurs: number[]): number | null {
  if (valeurs.length === 0) return null;
  return Math.round((valeurs.reduce((a, b) => a + b, 0) / valeurs.length) * 100) / 100;
}
