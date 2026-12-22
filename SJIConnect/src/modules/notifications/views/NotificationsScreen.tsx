import { AsyncBoundary, Badge, Banner, Button, Card, Row, Screen, Text } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { useNotificationsViewModel } from '../viewmodels/useNotificationsViewModel';

/** UC-E-18 / E-19 / E-21 : notifications internes et historique. */
export default function NotificationsScreen() {
  const vm = useNotificationsViewModel();
  return (
    <Screen onRefresh={vm.list.reload} refreshing={vm.list.loading}>
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
      {vm.nonLues > 0 ? <Button title={`Tout marquer comme lu (${vm.nonLues})`} variant="secondary" onPress={vm.toutLire} loading={vm.busy} /> : null}
      <AsyncBoundary state={vm.list} empty={{ when: (d) => d.length === 0, message: 'Aucune notification pour le moment.' }}>
        {(items) => items.map((n) => (
          <Card key={n.id} onPress={() => vm.ouvrir(n)} style={n.estLue ? undefined : { borderColor: '#1F4E8C', borderWidth: 2 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{n.titre}</Text>
              {!n.estLue ? <Badge label="Nouveau" tone="info" /> : null}
            </Row>
            <Text>{n.contenu}</Text>
            <Text variant="caption" muted>{formatDateTime(n.dateCreation)}</Text>
          </Card>
        ))}
      </AsyncBoundary>
    </Screen>
  );
}
