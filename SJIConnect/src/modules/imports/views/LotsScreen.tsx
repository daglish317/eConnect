import { useRouter } from 'expo-router';
import { AsyncBoundary, Button, Card, Row, Screen, Text } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { useLotsViewModel } from '../viewmodels/useLotsViewModel';
import { StatutLotBadge, StatutTraitementBadge } from './lotUi';

export default function LotsScreen() {
  const lots = useLotsViewModel();
  const router = useRouter();
  return (
    <Screen onRefresh={lots.reload} refreshing={lots.loading}>
      <Button title="Importer des notes" onPress={() => router.push('/import-notes')} />
      <AsyncBoundary state={lots} empty={{ when: (d) => d.length === 0, message: 'Aucun import pour le moment.' }}>
        {(items) => items.map((lot) => (
          <Card key={lot.id} onPress={() => router.push({ pathname: '/lot/[id]', params: { id: lot.id } })}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{lot.nomFichier}</Text>
              <StatutLotBadge lot={lot} />
            </Row>
            <Text muted>{formatDateTime(lot.dateImport)}{lot.auteurNom ? ` · ${lot.auteurNom}` : ''}</Text>
            <Row>
              <Text>{lot.nombreReussies} réussie(s) · {lot.nombreErreurs} erreur(s) / {lot.nombreLignes}</Text>
            </Row>
            <StatutTraitementBadge lot={lot} />
          </Card>
        ))}
      </AsyncBoundary>
    </Screen>
  );
}
