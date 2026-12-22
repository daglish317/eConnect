import { AsyncBoundary, Badge, Banner, Button, Card, FormSheet, Row, Screen, Text, TextField } from '@/core/ui';
import { useAnneesViewModel } from '../viewmodels/useAnneesViewModel';

export default function AnneesScreen() {
  const vm = useAnneesViewModel();
  return (
    <Screen onRefresh={vm.list.reload} refreshing={vm.list.loading}>
      <Button title="Nouvelle année académique" onPress={vm.startCreate} />
      <AsyncBoundary state={vm.list} empty={{ when: (d) => d.length === 0, message: 'Aucune année académique. Créez la première.' }}>
        {(annees) => annees.map((a) => (
          <Card key={a.id} onPress={() => vm.startEdit(a)}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="subtitle">{a.libelle}</Text>
              <Badge label="Modifier" tone="info" />
            </Row>
            <Text muted>{a.dateDebut} → {a.dateFin}</Text>
          </Card>
        ))}
      </AsyncBoundary>
      <FormSheet visible={vm.open} title={vm.editingId ? 'Modifier l\'année' : 'Nouvelle année'} onClose={vm.close}>
        <TextField label="Libellé" placeholder="2026-2027" value={vm.form.libelle} error={vm.fieldErrors.libelle}
          onChangeText={(libelle) => vm.setForm({ ...vm.form, libelle })} />
        <TextField label="Date de début" placeholder="AAAA-MM-JJ" value={vm.form.dateDebut} error={vm.fieldErrors.dateDebut}
          onChangeText={(dateDebut) => vm.setForm({ ...vm.form, dateDebut })} />
        <TextField label="Date de fin" placeholder="AAAA-MM-JJ" value={vm.form.dateFin} error={vm.fieldErrors.dateFin}
          onChangeText={(dateFin) => vm.setForm({ ...vm.form, dateFin })} />
        {vm.error && Object.keys(vm.fieldErrors).length === 0 ? <Banner tone="danger" message={vm.error} /> : null}
        <Button title="Enregistrer" onPress={vm.save} loading={vm.saving} />
        <Button title="Annuler" variant="ghost" onPress={vm.close} />
      </FormSheet>
    </Screen>
  );
}
