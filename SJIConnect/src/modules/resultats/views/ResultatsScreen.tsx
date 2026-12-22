import { useRouter } from 'expo-router';
import { Banner, Card, ConnectionBanner, EmptyState, LoadingView, Row, Screen, Segmented, Text } from '@/core/ui';
import { formatNote } from '@/core/utils/format';
import { useResultatsViewModel } from '../viewmodels/useResultatsViewModel';
import { SyncStatus } from './SyncStatus';

/** UC-E-11 (année), UC-E-12 (semestre), UC-E-13 (liste des UE). */
export default function ResultatsScreen() {
  const vm = useResultatsViewModel();
  const router = useRouter();
  return (
    <Screen onRefresh={vm.synchroniser} refreshing={vm.loading}>
      <ConnectionBanner />
      <SyncStatus compact />
      {vm.loading && !vm.charges ? <LoadingView /> : null}
      {vm.error && !vm.charges ? <Banner tone="danger" message={vm.error.message} /> : null}
      {vm.periodeIndisponible ? (
        <Banner tone="warning" message="Les résultats de cette période ne sont pas disponibles : ils ont peut-être été retirés pour correction. Vous serez notifié de leur republication." />
      ) : null}
      {vm.charges && vm.annees.length === 0 ? <EmptyState message="Aucun résultat publié pour le moment." /> : null}
      {vm.annees.length > 0 ? (
        <>
          <Text variant="label">Année académique</Text>
          <Segmented options={vm.annees.map((a) => ({ value: a.id, label: a.libelle }))} value={vm.anneeId ?? ''} onChange={vm.setAnnee} />
          <Text variant="label">Semestre</Text>
          <Segmented options={vm.semestresAnnee.map((s) => ({ value: s.semestreId, label: s.type }))} value={vm.semestre?.semestreId ?? ''} onChange={vm.setSemestre} />
        </>
      ) : null}
      {vm.semestre?.ues.map((ue) => (
        <Card key={ue.programmationId} onPress={() => router.push({ pathname: '/ue/[programmationId]', params: { programmationId: ue.programmationId } })}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle">{ue.code}</Text>
            <Text variant="subtitle">{ue.moyenneIndicative === null ? '—' : `${formatNote(ue.moyenneIndicative)} / 20`}</Text>
          </Row>
          <Text>{ue.intitule}</Text>
          <Text variant="caption" muted>{ue.credits} crédit(s) · {ue.notes.length} note(s) · moyenne simple indicative</Text>
        </Card>
      ))}
    </Screen>
  );
}
