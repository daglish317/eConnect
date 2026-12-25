import { StyleSheet, View } from 'react-native';
import { Badge, Banner, Button, Card, EmptyState, LoadingView, Text } from '@/core/ui';
import { formatDayHeading, formatRelativeTime } from '@/core/utils/relativeTime';
import { TypeActionAudit } from '@/core/types/enums';
import { ACTION_SHORT_LABELS } from '../models/Audit';
import { useAuditViewModel } from '../viewmodels/useAuditViewModel';

/** Liste d'entrées du journal (composant de vue réutilisé : audit global, historiques du coordonnateur). */
export function AuditList({ types }: { types: TypeActionAudit[] | null }) {
  const vm = useAuditViewModel(types);

  return (
    <>
      {vm.error ? <Banner tone="danger" message={vm.error.message} /> : null}
      {vm.entries.length === 0 && !vm.loading && !vm.error ? <EmptyState message="Aucune entrée pour ce filtre." /> : null}
      {vm.entries.map((e, index) => {
        const day = formatDayHeading(e.dateAction);
        const previous = index > 0 ? formatDayHeading(vm.entries[index - 1].dateAction) : '';
        const showDay = day !== previous;
        return (
          <View key={e.id} style={styles.group}>
            {showDay ? <Text style={styles.dayHeading}>{day}</Text> : null}
            <Card style={styles.entryCard}>
              <View style={styles.entryHeader}>
                <Text style={styles.entryTitle} numberOfLines={1}>
                  {ACTION_SHORT_LABELS[e.typeAction] ?? e.typeAction}
                </Text>
                {e.niveau !== 'INFO' ? (
                  <Badge label={e.niveau === 'CRITIQUE' ? 'Critique' : 'Avertissement'} tone={e.niveau === 'CRITIQUE' ? 'danger' : 'warning'} />
                ) : null}
              </View>
              <Text style={styles.entryMeta} numberOfLines={2}>
                {e.acteurNom}{e.nouvelleValeur ? ` · ${e.nouvelleValeur}` : e.cibleType ? ` · ${e.cibleType}` : ''}
                {' · '}{formatRelativeTime(e.dateAction)}
              </Text>
              {e.ancienneValeur ? <Text style={styles.entryDetail} numberOfLines={2}>Avant : {e.ancienneValeur}</Text> : null}
            </Card>
          </View>
        );
      })}
      {vm.loading ? <LoadingView /> : null}
      {vm.hasMore && !vm.loading && vm.entries.length > 0 ? <Button title="Charger plus" variant="secondary" onPress={vm.loadMore} /> : null}
      {!vm.loading ? <Button title="Actualiser" variant="ghost" onPress={vm.reload} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  dayHeading: { fontSize: 12, fontWeight: '700', color: '#5F5B73', marginTop: 8 },
  entryCard: { padding: 14, gap: 4 },
  entryHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  entryTitle: { flex: 1, fontSize: 14, fontWeight: '600', color: '#1E1B2E' },
  entryMeta: { fontSize: 12, color: '#5F5B73' },
  entryDetail: { fontSize: 11, color: '#5F5B73' },
});
