import { mapError, unwrap } from '@/core/errors/mapError';
import { PickedFile } from '@/core/import/tabularFile';
import { ImportRow } from '@/core/import/schema';
import { supabase } from '@/core/supabase/client';
import { FormatFichier, Role, TypeLot } from '@/core/types/enums';
import { LigneErreurImport, LotImport } from '../models/Import';

const BUCKET = 'imports-originaux';

type LotRow = {
  id: string; type: LotImport['type']; role_cible: Role | null; statut_lot_import: LotImport['statutLot'];
  statut_traitement: LotImport['statutTraitement']; format_fichier: FormatFichier; nom_fichier: string;
  chemin_fichier: string; nombre_lignes: number; nombre_reussies: number; nombre_erreurs: number;
  auteur_id: string; date_import: string; auteur?: { nom: string } | null;
};
type ErreurRow = { id: string; numero_ligne: number; champ_concerne: string; motif: LigneErreurImport['motif']; donnee_brute: string | null };

const LOT_SELECT = 'id, type, role_cible, statut_lot_import, statut_traitement, format_fichier, nom_fichier, chemin_fichier, nombre_lignes, nombre_reussies, nombre_erreurs, auteur_id, date_import, auteur:auteur_id(nom)';

const toLot = (r: LotRow): LotImport => ({
  id: r.id, type: r.type, roleCible: r.role_cible, statutLot: r.statut_lot_import, statutTraitement: r.statut_traitement,
  formatFichier: r.format_fichier, nomFichier: r.nom_fichier, cheminFichier: r.chemin_fichier, nombreLignes: r.nombre_lignes,
  nombreReussies: r.nombre_reussies, nombreErreurs: r.nombre_erreurs, auteurId: r.auteur_id, auteurNom: r.auteur?.nom,
  dateImport: r.date_import,
});

/** Moteur commun d'import (D3) : lots, erreurs, fichier original (Storage) et envoi des lignes de notes. */
export class LotImportRepository {
  async lister(type: TypeLot): Promise<LotImport[]> {
    const rows = unwrap(await supabase.from('lot_import').select(LOT_SELECT).eq('type', type)
      .order('date_import', { ascending: false }).limit(100));
    return (rows as unknown as LotRow[]).map(toLot);
  }

  async obtenir(id: string): Promise<LotImport> {
    const row = unwrap(await supabase.from('lot_import').select(LOT_SELECT).eq('id', id).single());
    return toLot(row as unknown as LotRow);
  }

  async listerErreurs(lotId: string): Promise<LigneErreurImport[]> {
    const rows = unwrap(await supabase.from('ligne_erreur_import')
      .select('id, numero_ligne, champ_concerne, motif, donnee_brute').eq('lot_import_id', lotId)
      .order('numero_ligne').limit(1000));
    return (rows as ErreurRow[]).map((r) => ({
      id: r.id, numeroLigne: r.numero_ligne, champConcerne: r.champ_concerne, motif: r.motif, donneeBrute: r.donnee_brute,
    }));
  }

  /** Conserve le fichier original dans Supabase Storage ; renvoie son chemin. */
  async deposerOriginal(utilisateurId: string, file: PickedFile): Promise<string> {
    const safeName = file.name.replace(/[^\w.\-]+/g, '_');
    const path = `${utilisateurId}/${Date.now()}_${safeName}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file.bytes, {
      contentType: file.mimeType ?? 'application/octet-stream', upsert: false,
    });
    if (error) throw mapError(error, 'Le fichier original n\'a pas pu être conservé.');
    return path;
  }

  async creerLot(p: { type: TypeLot; roleCible: Role | null; nomFichier: string; chemin: string; format: FormatFichier; nombreLignes: number }): Promise<string> {
    const { data, error } = await supabase.rpc('creer_lot_import', {
      p_type: p.type, p_role_cible: p.roleCible, p_nom_fichier: p.nomFichier, p_chemin_fichier: p.chemin,
      p_format: p.format, p_nombre_lignes: p.nombreLignes,
    });
    if (error) throw mapError(error);
    return data as string;
  }

  async envoyerLignesNotes(lotId: string, lignes: ImportRow[], final: boolean): Promise<void> {
    const { error } = await supabase.rpc('importer_lignes_notes', { p_lot_id: lotId, p_lignes: lignes, p_final: final });
    if (error) throw mapError(error);
  }
}

export const lotImportRepository = new LotImportRepository();
