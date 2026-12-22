import { TypeNotification } from '@/core/types/enums';

/** Classe Notification du diagramme (notification interne ; l'envoi push est suivi séparément — RG-13). */
export interface NotificationInterne {
  id: string;
  type: TypeNotification;
  titre: string;
  contenu: string;
  estLue: boolean;
  dateCreation: string;
  publicationId: string | null;
  semestreId: string | null;
}
