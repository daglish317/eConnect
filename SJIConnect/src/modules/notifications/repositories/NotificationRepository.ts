import { unwrap } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { NotificationInterne } from '../models/Notification';

type Row = {
  id: string; type: NotificationInterne['type']; titre: string; contenu: string; est_lue: boolean; date_creation: string;
  publication_id: string | null; publication: { semestre_id: string } | null;
};
const SELECT = 'id, type, titre, contenu, est_lue, date_creation, publication_id, publication:publication_id(semestre_id)';
const toModel = (r: Row): NotificationInterne => ({
  id: r.id, type: r.type, titre: r.titre, contenu: r.contenu, estLue: r.est_lue, dateCreation: r.date_creation,
  publicationId: r.publication_id, semestreId: r.publication?.semestre_id ?? null,
});

export class NotificationRepository {
  async lister(): Promise<NotificationInterne[]> {
    const rows = unwrap(await supabase.from('notification').select(SELECT).order('date_creation', { ascending: false }).limit(200));
    return (rows as unknown as Row[]).map(toModel);
  }
  async obtenir(id: string): Promise<NotificationInterne> {
    return toModel(unwrap(await supabase.from('notification').select(SELECT).eq('id', id).single()) as unknown as Row);
  }
  async marquerLue(id: string): Promise<void> {
    unwrap(await supabase.from('notification').update({ est_lue: true }).eq('id', id));
  }
  async marquerToutesLues(): Promise<void> {
    unwrap(await supabase.from('notification').update({ est_lue: true }).eq('est_lue', false));
  }
}

export const notificationRepository = new NotificationRepository();
