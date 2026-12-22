import { useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';
import { Badge, Banner, Button, Card, LoadingView, Row, Screen, Text, TextField } from '@/core/ui';
import { ROLE_LABELS } from '@/core/types/enums';
import { useCompteDetailViewModel } from '../viewmodels/useCompteDetailViewModel';
import { IdentifiantsCard } from './IdentifiantsCard';

export default function CompteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useCompteDetailViewModel(id);
  const c = vm.compte.data;
  if (!c) return <Screen>{vm.compte.error ? <Banner tone="danger" message={vm.compte.error.message} /> : <LoadingView />}</Screen>;
  const set = (patch: Partial<typeof vm.form>) => vm.setForm({ ...vm.form, ...patch });
  const confirm = (titre: string, texte: string, action: () => void) =>
    Alert.alert(titre, texte, [{ text: 'Annuler', style: 'cancel' }, { text: 'Confirmer', style: 'destructive', onPress: action }]);

  return (
    <Screen>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Badge label={ROLE_LABELS[c.role]} tone="info" />
          <Badge label={c.statut === 'ACTIF' ? 'Actif' : 'Désactivé'} tone={c.statut === 'ACTIF' ? 'success' : 'danger'} />
        </Row>
        {c.doitChangerMotDePasse ? <Text variant="caption" color="#9A6200">Doit changer son mot de passe à la prochaine connexion.</Text> : null}
        {c.lotCreationId ? <Text variant="caption" muted>Créé par import.</Text> : null}
      </Card>
      {vm.message ? <Banner tone="success" message={vm.message} /> : null}
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
      <Card>
        <TextField label="Nom" autoCapitalize="words" value={vm.form.nom} onChangeText={(nom) => set({ nom })} />
        <TextField label="E-mail" keyboardType="email-address" value={vm.form.email} onChangeText={(email) => set({ email })} />
        {c.role === 'ETUDIANT' ? (
          <>
            <TextField label="Matricule" autoCapitalize="characters" value={vm.form.matricule} onChangeText={(matricule) => set({ matricule })} />
            <TextField label="Programme" value={vm.form.programme} onChangeText={(programme) => set({ programme })} />
            <TextField label="Niveau" value={vm.form.niveau} onChangeText={(niveau) => set({ niveau })} />
          </>
        ) : null}
        <Button title="Enregistrer les modifications" onPress={vm.enregistrer} loading={vm.busy} />
      </Card>
      <Button
        title={c.statut === 'ACTIF' ? 'Désactiver le compte' : 'Activer le compte'} variant={c.statut === 'ACTIF' ? 'danger' : 'primary'} loading={vm.busy}
        onPress={() => (c.statut === 'ACTIF'
          ? confirm('Désactiver le compte', 'L\'utilisateur ne pourra plus se connecter.', () => void vm.basculerStatut())
          : void vm.basculerStatut())}
      />
      <Button title="Réinitialiser le mot de passe" variant="secondary" loading={vm.busy}
        onPress={() => confirm('Réinitialiser', 'Un nouveau mot de passe temporaire sera généré et son changement sera obligatoire.', () => void vm.reinitialiser())} />
      {vm.identifiant ? <IdentifiantsCard items={[vm.identifiant]} /> : null}
    </Screen>
  );
}
