import { Banner, Button, Card, ConnectionBanner, Screen, Text, TextField } from '@/core/ui';
import { useLoginViewModel } from '../viewmodels/useLoginViewModel';

export default function LoginScreen() {
  const vm = useLoginViewModel();
  return (
    <Screen>
      <ConnectionBanner />
      <Text variant="title" style={{ marginTop: 32 }}>SJI Connect</Text>
      <Text muted>Connectez-vous avec votre compte institutionnel Saint Jean Ingénieur.</Text>
      {vm.notice ? <Banner tone="warning" message={vm.notice} /> : null}
      <Card>
        <TextField
          label="E-mail institutionnel" value={vm.email} onChangeText={vm.setEmail}
          keyboardType="email-address" autoComplete="email" textContentType="emailAddress" editable={!vm.loading}
        />
        <TextField
          label="Mot de passe" value={vm.password} onChangeText={vm.setPassword}
          secureTextEntry autoComplete="password" textContentType="password" editable={!vm.loading}
          onSubmitEditing={vm.submit}
        />
        {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
        <Button title="Se connecter" onPress={vm.submit} loading={vm.loading} />
      </Card>
    </Screen>
  );
}
