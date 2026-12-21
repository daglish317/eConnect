import { AsyncBoundary, Badge, Banner, Button, Card, FormSheet, Row, Screen, Text, TextField } from '@/core/ui';
import { useMatieresViewModel } from '../viewmodels/useMatieresViewModel';

export default function MatieresScreen() {
  const vm = useMatieresViewModel();
  return (
    <Screen onRefresh={vm.list.reload} refreshing={vm.list.loading}>
      <Button title="Nouvelle matière / UE" onPress={vm.startCreate} />
      <TextField label="Rechercher" placeholder="Code ou intitulé" value={vm.query} onChangeText={vm.setQuery} />
      <AsyncBoundary state={vm.list} empty={{ when: (d) => d.length === 0, message: 'Aucune matière enregistrée.' }}>
        {() => vm.matieres.length === 0
          ? <Text muted>Aucun résultat pour cette recherche.</Text>
          : vm.matieres.map((m) => (
            <Card key={m.id} onPress={() => vm.startEdit(m)}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="subtitle">{m.code}</Text>
                <Badge label={`${m.credits} crédit${m.credits > 1 ? 's' : ''}`} tone="info" />
              </Row>
              <Text>{m.intitule}</Text>
            </Card>
          ))}
      </AsyncBoundary>
      <FormSheet visible={vm.open} title={vm.editingId ? 'Modifier la matière' : 'Nouvelle matière'} onClose={vm.close}>
        <TextField label="Code" autoCapitalize="characters" value={vm.form.code} error={vm.fieldErrors.code}
          onChangeText={(code) => vm.setForm({ ...vm.form, code })} />
        <TextField label="Intitulé" autoCapitalize="sentences" value={vm.form.intitule} error={vm.fieldErrors.intitule}
          onChangeText={(intitule) => vm.setForm({ ...vm.form, intitule })} />
        <TextField label="Crédits" keyboardType="number-pad" value={vm.form.credits} error={vm.fieldErrors.credits}
          onChangeText={(credits) => vm.setForm({ ...vm.form, credits })} />
        {vm.error && Object.keys(vm.fieldErrors).length === 0 ? <Banner tone="danger" message={vm.error} /> : null}
        <Button title="Enregistrer" onPress={vm.save} loading={vm.saving} />
        <Button title="Annuler" variant="ghost" onPress={vm.close} />
      </FormSheet>
    </Screen>
  );
}
