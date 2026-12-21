import { Badge, Card, Row, Text } from '@/core/ui';
import { formatNote } from '@/core/utils/format';
import { Note, STATUT_NOTE_LABELS, TYPE_EVALUATION_LABELS } from '../models/Note';

export function NoteCard({ note, onPress }: { note: Note; onPress?: () => void }) {
  const tone = note.statut === 'VALIDEE' ? 'success' : note.statut === 'EN_VERIFICATION' ? 'info' : note.statut === 'REJETEE' ? 'danger' : 'warning';
  return (
    <Card onPress={onPress}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="subtitle">{formatNote(note.valeur)} / 20</Text>
        <Badge label={STATUT_NOTE_LABELS[note.statut]} tone={tone} />
      </Row>
      <Text>{note.matricule} · {note.etudiantNom}</Text>
      <Text muted>{note.matiereCode} — {note.matiereIntitule}</Text>
      <Text variant="caption" muted>
        {TYPE_EVALUATION_LABELS[note.typeEvaluation]} · {note.libelleEvaluation}{note.ligneSource ? ` · ligne ${note.ligneSource}` : ''}
      </Text>
    </Card>
  );
}
