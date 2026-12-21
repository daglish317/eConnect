import { Card, EmptyState, LoadingView, Row, Screen, SectionTitle, Text } from '@/core/ui';
import { formatNote } from '@/core/utils/format';
import { TYPE_EVALUATION_LABELS } from '@/modules/notes/models/Note';
import { semestreTitre } from '../models/Resultats';
import { useUeDetailViewModel } from '../viewmodels/useUeDetailViewModel';

/** UC-E-14 : détail d'une UE et de ses notes. */
export default function UeDetailScreen() {
  const { ue, semestre, loading } = useUeDetailViewModel();
  if (!ue || !semestre) return <Screen>{loading ? <LoadingView /> : <EmptyState message="Cette unité d'enseignement n'est plus disponible." />}</Screen>;
  return (
    <Screen>
      <Card>
        <Text variant="title">{ue.code}</Text>
        <Text variant="subtitle">{ue.intitule}</Text>
        <Text muted>{ue.credits} crédit(s) · {semestreTitre(semestre)}</Text>
        <Text variant="caption" muted>
          Moyenne simple indicative : {ue.moyenneIndicative === null ? '—' : `${formatNote(ue.moyenneIndicative)} / 20`} (hors coefficients).
        </Text>
      </Card>
      <SectionTitle>Notes</SectionTitle>
      {ue.notes.map((n) => (
        <Card key={n.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle">{n.libelle}</Text>
            <Text variant="subtitle">{formatNote(n.valeur)} / 20</Text>
          </Row>
          <Text variant="caption" muted>{TYPE_EVALUATION_LABELS[n.typeEvaluation]}</Text>
        </Card>
      ))}
    </Screen>
  );
}
