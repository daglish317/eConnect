import { useRouter } from 'expo-router';
import { Banner, Card, ConnectionBanner, EmptyState, LoadingView, Row, Screen, SectionTitle, Text } from '@/core/ui';
import { formatDate } from '@/core/utils/format';
import { useProfil } from '@/modules/auth/viewmodels/SessionProvider';
import { semestreTitre } from '../models/Resultats';
import { useResultats } from '../viewmodels/ResultatsProvider';
import { SyncStatus } from './SyncStatus';

/** UC-E-06 (profil académique), UC-E-07 (période en cours), UC-E-08 (derniers résultats publiés). */
export default function AccueilScreen() {
  const profil = useProfil();
  const { charges, loading, error, synchroniser } = useResultats();
  const router = useRouter();
  const snap = charges?.snapshot;
  const derniers = [...(snap?.semestres ?? [])]
    .sort((a, b) => (b.datePublication ?? '').localeCompare(a.datePublication ?? '')).slice(0, 3);

  return (
    <Screen onRefresh={synchroniser} refreshing={loading}>
      <ConnectionBanner />
      <Text variant="title">Bonjour {profil.nom.split(' ')[0]}</Text>
      {loading && !charges ? <LoadingView /> : null}
      {error && !charges ? <Banner tone="danger" message={error.message} action={{ label: 'Réessayer', onPress: () => void synchroniser() }} /> : null}
      <SyncStatus compact />

      {snap ? (
        <>
          <Card>
            <Text variant="label">Profil académique</Text>
            {snap.profilAcademique ? (
              <>
                <Text variant="subtitle">{snap.profilAcademique.matricule}</Text>
                <Text muted>{snap.profilAcademique.programme} · {snap.profilAcademique.niveau}</Text>
              </>
            ) : <Text muted>Profil étudiant non renseigné. Contactez l'administration.</Text>}
          </Card>
          <Card>
            <Text variant="label">Période en cours</Text>
            {snap.semestreCourant
              ? <Text variant="subtitle">{snap.semestreCourant.type} — {snap.semestreCourant.anneeLibelle}</Text>
              : <Text muted>Aucun semestre n'est actuellement en cours.</Text>}
          </Card>
          <SectionTitle>Derniers résultats publiés</SectionTitle>
          {derniers.length === 0 ? <EmptyState message="Aucun résultat publié pour le moment." /> : derniers.map((s) => (
            <Card key={s.semestreId} onPress={() => router.push({ pathname: '/resultats', params: { semestreId: s.semestreId } })}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="subtitle">{semestreTitre(s)}</Text>
                <Text variant="caption" muted>{formatDate(s.datePublication)}</Text>
              </Row>
              <Text muted>{s.ues.length} unité(s) d'enseignement</Text>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}
