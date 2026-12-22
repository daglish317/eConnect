import { Banner, Button, Card, Screen, Segmented, Text, TextField } from '@/core/ui';
import { useCompteFormViewModel } from '../viewmodels/useCompteFormViewModel';

export default function CompteNouveauScreen() {
  const vm = useCompteFormViewModel();
  if (vm.emailCree) {
    return (
      <Screen>
        <Banner tone="success" message={`Compte créé pour ${vm.emailCree}. Les identifiants ont été envoyés à cette adresse.`} />
        <Button title="Créer un autre compte" variant="secondary" onPress={vm.nouveau} />
      </Screen>
    );
  }
  const set = (patch: Partial<typeof vm.form>) => vm.setForm({ ...vm.form, ...patch });
  return (
    <Screen>
      <Card>
        <Text variant="label">Rôle</Text>
        <Segmented
          options={[{ value: 'ETUDIANT', label: 'Étudiant' }, { value: 'COORDONNATEUR', label: 'Coordonnateur' }, { value: 'ADMINISTRATEUR', label: 'Administrateur' }]}
          value={vm.form.role} onChange={(role) => set({ role })}
        />
        <TextField label="Nom complet" autoCapitalize="words" value={vm.form.nom} onChangeText={(nom) => set({ nom })} />
        <TextField label="E-mail institutionnel" keyboardType="email-address" value={vm.form.email} onChangeText={(email) => set({ email })} />
        {vm.form.role === 'ETUDIANT' ? (
          <>
            <TextField label="Matricule" autoCapitalize="characters" value={vm.form.matricule} onChangeText={(matricule) => set({ matricule })} />
            <TextField label="Programme" autoCapitalize="sentences" value={vm.form.programme} onChangeText={(programme) => set({ programme })} />
            <TextField label="Niveau" value={vm.form.niveau} onChangeText={(niveau) => set({ niveau })} />
          </>
        ) : (
          <Banner tone="info" message="Un mot de passe temporaire sera envoyé par e-mail. Son changement sera obligatoire à la première connexion." />
        )}
        {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
        <Button title="Créer le compte" onPress={vm.submit} loading={vm.saving} />
      </Card>
    </Screen>
  );
}
