import { Badge, Banner, Button, Card, EmptyState, FormSheet, LoadingView, Row, Screen, SelectField, Segmented, Text, TextField } from '@/core/ui';
import { useSemestresViewModel } from '../viewmodels/useSemestresViewModel';

export default function SemestresScreen() {
  const vm = useSemestresViewModel();
  return (
    <Screen onRefresh={vm.options.reload} refreshing={vm.options.loading}>
      {vm.options.loading && vm.annees.length === 0 ? <LoadingView /> : null}
      <SelectField
        label="Année académique" value={vm.anneeId} onChange={vm.setAnneeId}
        options={vm.annees.map((a) => ({ value: a.id, label: a.libelle }))}
      />
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
      <Button title="Nouveau semestre" onPress={vm.startCreate} disabled={!vm.anneeId || vm.semestres.length >= 2} />
      {vm.anneeId && vm.semestres.length === 0 ? <EmptyState message="Aucun semestre pour cette année (S1 et S2 au maximum)." /> : null}
      {vm.semestres.map((s) => (
        <Card key={s.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle">{s.type}</Text>
            {s.estEnCours ? <Badge label="En cours" tone="success" /> : null}
          </Row>
          <Text muted>{s.dateDebut} → {s.dateFin}</Text>
          <Row style={{ marginTop: 8 }}>
            <Button title="Modifier" variant="secondary" onPress={() => vm.startEdit(s)} style={{ flex: 1 }} />
            <Button title={s.estEnCours ? 'Retirer « en cours »' : 'Marquer en cours'} variant="secondary"
              onPress={() => vm.basculerEnCours(s)} loading={vm.busy} style={{ flex: 1 }} />
          </Row>
        </Card>
      ))}
      <FormSheet visible={vm.open} title={vm.editingId ? 'Modifier le semestre' : 'Nouveau semestre'} onClose={vm.close}>
        <Segmented options={[{ value: 'S1', label: 'S1' }, { value: 'S2', label: 'S2' }]} value={vm.form.type}
          onChange={(type) => vm.setForm({ ...vm.form, type })} />
        {vm.fieldErrors.type ? <Banner tone="danger" message={vm.fieldErrors.type} /> : null}
        <TextField label="Date de début" placeholder="AAAA-MM-JJ" value={vm.form.dateDebut} error={vm.fieldErrors.dateDebut}
          onChangeText={(dateDebut) => vm.setForm({ ...vm.form, dateDebut })} />
        <TextField label="Date de fin" placeholder="AAAA-MM-JJ" value={vm.form.dateFin} error={vm.fieldErrors.dateFin}
          onChangeText={(dateFin) => vm.setForm({ ...vm.form, dateFin })} />
        {vm.error && Object.keys(vm.fieldErrors).length === 0 ? <Banner tone="danger" message={vm.error} /> : null}
        <Button title="Enregistrer" onPress={vm.save} loading={vm.busy} />
        <Button title="Annuler" variant="ghost" onPress={vm.close} />
      </FormSheet>
    </Screen>
  );
}
