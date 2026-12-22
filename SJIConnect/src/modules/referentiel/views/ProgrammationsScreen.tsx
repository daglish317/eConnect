import { AsyncBoundary, Badge, Banner, Button, Card, Row, Screen, SectionTitle, SelectField, Text } from '@/core/ui';
import { semestreLabel } from '../models/Referentiel';
import { useProgrammationsViewModel } from '../viewmodels/useProgrammationsViewModel';

export default function ProgrammationsScreen() {
  const vm = useProgrammationsViewModel();
  return (
    <Screen onRefresh={vm.programmations.reload} refreshing={vm.programmations.loading}>
      <SelectField
        label="Semestre" value={vm.semestreId} onChange={vm.setSemestreId}
        options={vm.options.semestres.map((s) => ({ value: s.id, label: semestreLabel(s) }))}
      />
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
      <Card>
        <Text variant="label">Programmer une matière</Text>
        <SelectField
          label="Matière" value={vm.matiereId} onChange={vm.setMatiereId}
          options={vm.disponibles.map((m) => ({ value: m.id, label: `${m.code} — ${m.intitule}` }))}
        />
        <Button title="Programmer dans ce semestre" onPress={vm.programmer} disabled={!vm.matiereId || !vm.semestreId} loading={vm.busy} />
      </Card>
      <SectionTitle>Matières programmées</SectionTitle>
      <AsyncBoundary state={vm.programmations} empty={{ when: (d) => d.length === 0, message: 'Aucune matière programmée dans ce semestre.' }}>
        {(items) => items.map((p) => (
          <Card key={p.id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="subtitle">{p.matiere?.code}</Text>
              <Badge label={p.statut === 'ACTIVE' ? 'Active' : 'Retirée'} tone={p.statut === 'ACTIVE' ? 'success' : 'neutral'} />
            </Row>
            <Text>{p.matiere?.intitule}</Text>
            {p.statut === 'ACTIVE' ? (
              <Button title="Retirer (historique conservé)" variant="secondary" onPress={() => vm.retirer(p.id)} loading={vm.busy} />
            ) : (
              <Text variant="caption" muted>Programmation retirée — conservée pour l'historique (RG-11). Reprogrammez la matière pour la réactiver.</Text>
            )}
          </Card>
        ))}
      </AsyncBoundary>
    </Screen>
  );
}
