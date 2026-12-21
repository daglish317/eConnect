import * as DocumentPicker from 'expo-document-picker';
import { AppError } from '../errors/AppError';
import { PickedFile } from './tabularFile';

/** Adaptateur appareil : sélection d'un fichier CSV/Excel et lecture binaire. Renvoie null si l'utilisateur annule. */
export async function pickTabularFile(): Promise<PickedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'text/csv', 'text/comma-separated-values', 'text/plain', 'application/csv',
      'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || result.assets.length === 0) return null;
  const asset = result.assets[0];
  try {
    const response = await fetch(asset.uri);
    const bytes = await response.arrayBuffer();
    return { name: asset.name, mimeType: asset.mimeType, bytes };
  } catch (e) {
    throw new AppError('FICHIER_INVALIDE', 'Impossible de lire le fichier sélectionné.', e);
  }
}
