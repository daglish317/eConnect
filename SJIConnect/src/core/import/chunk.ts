export const CHUNK_SIZE = 400;

/** Découpe pour l'envoi par blocs (limite serveur : 2000 lignes par appel). */
export function chunk<T>(items: T[], size = CHUNK_SIZE): T[][] {
  if (size <= 0) throw new Error('La taille de bloc doit être positive.');
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
