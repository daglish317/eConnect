import { mapError } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { PlateformeAppareil } from '@/core/types/enums';

/** Jetons FCM (classe JetonAppareil) — enregistrement, réassociation et suppression côté serveur. */
export class AppareilRepository {
  async enregistrer(token: string, plateforme: PlateformeAppareil): Promise<void> {
    const { error } = await supabase.rpc('enregistrer_jeton_appareil', { p_token: token, p_plateforme: plateforme });
    if (error) throw mapError(error);
  }

  async supprimer(token: string): Promise<void> {
    const { error } = await supabase.rpc('supprimer_jeton_appareil', { p_token: token });
    if (error) throw mapError(error);
  }

  /** Préférence de réception push (UC-E-20), partagée avec D4 qui la respecte à l'envoi. */
  async definirPreferencePush(active: boolean): Promise<void> {
    const { error } = await supabase.rpc('definir_preference_push', { p_active: active });
    if (error) throw mapError(error);
  }
}

export const appareilRepository = new AppareilRepository();
