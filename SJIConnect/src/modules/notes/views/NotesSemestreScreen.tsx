import { useLocalSearchParams } from 'expo-router';
import { AsyncBoundary, Banner, Button, Screen, Text, TextField } from '@/core/ui';
import { useNotesSemestreViewModel } from '../viewmodels/useNotesSemestreViewModel';
import { NoteCard } from './NoteCard';
import { NoteEditSheet } from './NoteEditSheet';

export default function NotesSemestreScreen() {
  const { semestreId } = useLocalSearchParams<{ semestreId: string }>();
  const vm = useNotesSemestreViewModel(semestreId);
  return (
    <Screen onRefresh={vm.notes.reload} refreshing={vm.notes.loading}>
      <Banner tone="info" message="Une note publiée se corrige après retrait de la publication. Elle repasse alors en vérification : validez les corrections avant de republier." />
      {vm.message ? <Banner tone={vm.message.tone} message={vm.message.text} /> : null}
      {vm.error && !vm.editing ? <Banner tone="danger" message={vm.error} /> : null}
      {vm.enVerification > 0 ? (
        <Button title={`Valider les corrections (${vm.enVerification})`} onPress={vm.validerCorrections} loading={vm.busy} />
      ) : null}
      <TextField label="Rechercher" placeholder="Matricule, nom ou code matière" value={vm.query} onChangeText={vm.setQuery} />
      <AsyncBoundary state={vm.notes} empty={{ when: (d) => d.length === 0, message: 'Aucune note pour ce semestre.' }}>
        {() => vm.filtered.length === 0
          ? <Text muted>Aucun résultat.</Text>
          : vm.filtered.map((n) => (
            <NoteCard key={n.id} note={n} onPress={n.statut !== 'REJETEE' ? () => { vm.clearError(); vm.setEditing(n); } : undefined} />
          ))}
      </AsyncBoundary>
      <NoteEditSheet note={vm.editing} error={vm.error} busy={vm.busy} onSave={vm.corriger} onClose={() => vm.setEditing(null)} />
    </Screen>
  );
}
