import { useRouter } from 'expo-router';
import { Banner, Button, Card, Screen, Text, TextField } from '@/core/ui';
import { useChangePasswordViewModel } from '../viewmodels/useChangePasswordViewModel';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const vm = useChangePasswordViewModel(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  });
  return (
    <Screen>
      <Text variant="title">Changer mon mot de passe</Text>
      {vm.obligatoire ? (
        <Banner tone="warning" message="Pour sécuriser votre compte, vous devez définir un nouveau mot de passe avant de continuer." />
      ) : null}
      <Card>
        {!vm.obligatoire ? (
          <TextField label="Mot de passe actuel" secureTextEntry value={vm.actuel} onChangeText={vm.setActuel} />
        ) : null}
        <TextField label="Nouveau mot de passe" secureTextEntry value={vm.nouveau} onChangeText={vm.setNouveau}
          hint="Au moins 8 caractères, avec une lettre et un chiffre." />
        <TextField label="Confirmer le nouveau mot de passe" secureTextEntry value={vm.confirmation} onChangeText={vm.setConfirmation} />
        {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
        {vm.success ? <Banner tone="success" message="Mot de passe modifié." /> : null}
        <Button title="Enregistrer" onPress={vm.submit} loading={vm.loading} />
      </Card>
    </Screen>
  );
}
