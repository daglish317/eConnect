import { Badge } from '@/core/ui';
import { LotImport, STATUT_LOT_LABELS, STATUT_TRAITEMENT_LABELS } from '../models/Import';

export function StatutLotBadge({ lot }: { lot: LotImport }) {
  const tone = lot.statutLot === 'VALIDE' ? 'success' : lot.statutLot === 'REJETE' ? 'danger' : lot.statutLot === 'EN_VERIFICATION' ? 'info' : 'warning';
  return <Badge label={STATUT_LOT_LABELS[lot.statutLot]} tone={tone} />;
}

export function StatutTraitementBadge({ lot }: { lot: LotImport }) {
  const tone = lot.statutTraitement === 'TERMINE' ? 'success' : lot.statutTraitement === 'ECHOUE' ? 'danger' : 'warning';
  return <Badge label={STATUT_TRAITEMENT_LABELS[lot.statutTraitement]} tone={tone} />;
}
