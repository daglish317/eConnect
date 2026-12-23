import { Stack } from 'expo-router';
import { ConnectivityProvider } from '@/core/connectivity/ConnectivityProvider';
import { LoadingView } from '@/core/ui';
import { SessionProvider, useSession } from '@/modules/auth/viewmodels/SessionProvider';

function RootNavigator() {
  const { session } = useSession();
  if (session.status === 'loading') return <LoadingView label="Ouverture de la session…" />;

  const authenticated = session.status === 'authenticated';
  const role = authenticated ? session.profil.role : null;
  const mustChangePassword = authenticated && session.profil.doitChangerMotDePasse;
  const ready = authenticated && !mustChangePassword; // RG-04 : rien d'autre n'est accessible tant que le mot de passe n'est pas changé

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="confidentialite" />
      <Stack.Protected guard={!authenticated} redirectTo="index">
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={authenticated} redirectTo="index">
        <Stack.Screen name="changer-mot-de-passe" options={{ headerShown: true, title: 'Mot de passe', headerBackVisible: !mustChangePassword, gestureEnabled: !mustChangePassword }} />
      </Stack.Protected>
      <Stack.Protected guard={ready && role === 'ETUDIANT'} redirectTo="index">
        <Stack.Screen name="(etudiant)" />
      </Stack.Protected>
      <Stack.Protected guard={ready && role === 'COORDONNATEUR'} redirectTo="index">
        <Stack.Screen name="(coordonnateur)" />
      </Stack.Protected>
      <Stack.Protected guard={ready && role === 'ADMINISTRATEUR'} redirectTo="index">
        <Stack.Screen name="(administration)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ConnectivityProvider>
      <SessionProvider>
        <RootNavigator />
      </SessionProvider>
    </ConnectivityProvider>
  );
}
