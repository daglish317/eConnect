import { Badge, Banner, Button, Card, EmptyState, LoadingView, Row, Text } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { ACTION_LABELS } from '../models/Audit';
import { useAuditViewModel } from '../viewmodels/useAuditViewModel';
import { TypeActionAudit } from '@/core/types/enums';

/** Liste d'entrées du journal (composant de vue réutilisé : audit global, historiques du coordonnateur). */
export function AuditList({ types }: { types: TypeActionAudit[] | null }) {
  const vm = useAuditViewModel(types);
  return (
    <>
      {vm.error ? <Banner tone="danger" message={vm.error.message} /> : null}
      {vm.entries.length === 0 && !vm.loading && !vm.error ? <EmptyState message="Aucune entrée pour ce filtre." /> : null}
      {vm.entries.map((e) => (
        <Card key={e.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{ACTION_LABELS[e.typeAction] ?? e.typeAction}</Text>
            {e.niveau !== 'INFO' ? <Badge label={e.niveau === 'CRITIQUE' ? 'Critique' : 'Avertissement'} tone={e.niveau === 'CRITIQUE' ? 'danger' : 'warning'} /> : null}
          </Row>
          <Text muted>{e.acteurNom} · {formatDateTime(e.dateAction)}</Text>
          {e.cibleType ? <Text variant="caption" muted>Ressource : {e.cibleType}</Text> : null}
          {e.ancienneValeur ? <Text variant="caption" muted numberOfLines={3}>Avant : {e.ancienneValeur}</Text> : null}
          {e.nouvelleValeur ? <Text variant="caption" muted numberOfLines={3}>Après : {e.nouvelleValeur}</Text> : null}
        </Card>
      ))}
      {vm.loading ? <LoadingView /> : null}
      {vm.hasMore && !vm.loading && vm.entries.length > 0 ? <Button title="Charger plus" variant="secondary" onPress={vm.loadMore} /> : null}
      {!vm.loading ? <Button title="Actualiser" variant="ghost" onPress={vm.reload} /> : null}
    </>
  );
}
