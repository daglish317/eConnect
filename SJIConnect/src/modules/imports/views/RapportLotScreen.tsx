import { useLocalSearchParams } from 'expo-router';
import { Banner, Card, EmptyState, LoadingView, Row, Screen, Text } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { MOTIF_LABELS } from '../models/Import';
import { useRapportLotViewModel } from '../viewmodels/useRapportLotViewModel';
import { StatutTraitementBadge } from './lotUi';

export default function RapportLotScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useRapportLotViewModel(id);
  const lot = vm.lot.data;
  return (
    <Screen onRefresh={vm.reload} refreshing={vm.lot.loading}>
      {vm.lot.error ? <Banner tone="danger" message={vm.lot.error.message} /> : null}
      {!lot ? <LoadingView /> : (
        <>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{lot.nomFichier}</Text>
              <StatutTraitementBadge lot={lot} />
            </Row>
            <Text muted>{formatDateTime(lot.dateImport)} · {lot.formatFichier}</Text>
            <Text>{lot.nombreReussies} réussie(s) · {lot.nombreErreurs} erreur(s) sur {lot.nombreLignes} ligne(s)</Text>
          </Card>
          {(vm.erreurs.data ?? []).length === 0 ? <EmptyState message="Aucune erreur détectée." /> : (vm.erreurs.data ?? []).map((e) => (
            <Card key={e.id}>
              <Text variant="subtitle">Ligne {e.numeroLigne} · {e.champConcerne}</Text>
              <Text color="#B3261E">{MOTIF_LABELS[e.motif]}</Text>
              {e.donneeBrute ? <Text variant="caption" muted>{e.donneeBrute}</Text> : null}
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}
