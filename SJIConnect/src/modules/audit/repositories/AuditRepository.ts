import { unwrap } from '@/core/errors/mapError';
import { supabase } from '@/core/supabase/client';
import { TypeActionAudit } from '@/core/types/enums';
import { EntreeAudit } from '../models/Audit';

type Row = {
  id: string; type_action: TypeActionAudit; cible_type: string | null; cible_id: string | null;
  ancienne_valeur: string | null; nouvelle_valeur: string | null; niveau: EntreeAudit['niveau']; date_action: string;
  acteur: { nom: string } | null;
};

export const PAGE_SIZE = 30;

/** Journal d'audit en lecture seule (RG-12) : les droits d'accès sont portés par la RLS (admin : tout ; coordonnateur : périmètre limité). */
export class AuditRepository {
  async lister(types: TypeActionAudit[] | null, page: number): Promise<EntreeAudit[]> {
    let q = supabase.from('journal_audit')
      .select('id, type_action, cible_type, cible_id, ancienne_valeur, nouvelle_valeur, niveau, date_action, acteur:acteur_id(nom)')
      .order('date_action', { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    if (types) q = q.in('type_action', types);
    return (unwrap(await q) as unknown as Row[]).map((r) => ({
      id: r.id, acteurNom: r.acteur?.nom ?? 'Système', typeAction: r.type_action, cibleType: r.cible_type, cibleId: r.cible_id,
      ancienneValeur: r.ancienne_valeur, nouvelleValeur: r.nouvelle_valeur, niveau: r.niveau, dateAction: r.date_action,
    }));
  }
}

export const auditRepository = new AuditRepository();
