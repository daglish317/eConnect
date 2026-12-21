import { appareilRepository, AppareilRepository } from '@/modules/appareils/repositories/AppareilRepository';
import { NotificationInterne } from '../models/Notification';
import { NotificationRepository, notificationRepository } from '../repositories/NotificationRepository';

export class NotificationService {
  constructor(
    private readonly repo: NotificationRepository = notificationRepository,
    private readonly appareils: AppareilRepository = appareilRepository,
  ) {}

  lister = (): Promise<NotificationInterne[]> => this.repo.lister();
  obtenir = (id: string): Promise<NotificationInterne> => this.repo.obtenir(id);
  marquerToutesLues = (): Promise<void> => this.repo.marquerToutesLues();

  /** UC-E-19 : marque la notification comme lue et renvoie la période concernée (semestre) si elle existe. */
  async ouvrir(n: NotificationInterne): Promise<{ semestreId: string | null }> {
    if (!n.estLue) await this.repo.marquerLue(n.id);
    return { semestreId: n.semestreId };
  }

  /** UC-E-20 : préférence de réception push (contrat D1/D4 : respectée par la sélection d'envoi côté serveur). */
  definirPreferencePush = (active: boolean): Promise<void> => this.appareils.definirPreferencePush(active);
}

export const notificationService = new NotificationService();
