import { useRouter } from 'expo-router';
import { Card, EmptyState, LoadingView, Row, Screen, Text } from '@/core/ui';
import { formatDate, formatNote } from '@/core/utils/format';
import { moyenneSimple } from '@/core/utils/notes';
import { semestreTitre } from '../models/Resultats';
import { useResultats } from '../viewmodels/ResultatsProvider';
import { SyncStatus } from './SyncStatus';

/** UC-E-15 : historique des résultats (tous les semestres publiés). */
export default function HistoriqueScreen() {
  const { charges, loading, synchroniser } = useResultats();
  const router = useRouter();
  const semestres = charges?.snapshot.semestres ?? [];
  return (
    <Screen onRefresh={synchroniser} refreshing={loading}>
      <SyncStatus compact />
      {loading && !charges ? <LoadingView /> : null}
      {charges && semestres.length === 0 ? <EmptyState message="Aucun résultat publié pour le moment." /> : null}
      {semestres.map((s) => {
        const moy = moyenneSimple(s.ues.map((u) => u.moyenneIndicative).filter((m): m is number => m !== null));
        return (
          <Card key={s.semestreId} onPress={() => router.push({ pathname: '/resultats', params: { semestreId: s.semestreId } })}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="subtitle">{semestreTitre(s)}</Text>
              <Text variant="caption" muted>Publié le {formatDate(s.datePublication)}</Text>
            </Row>
            <Text muted>{s.ues.length} UE · moyenne simple indicative {moy === null ? '—' : `${formatNote(moy)} / 20`}</Text>
          </Card>
        );
      })}
    </Screen>
  );
}
