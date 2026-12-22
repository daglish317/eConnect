import { Stack } from 'expo-router';

export default function AdministrationLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="compte-nouveau" options={{ title: 'Nouveau compte' }} />
      <Stack.Screen name="compte/[id]" options={{ title: 'Compte' }} />
      <Stack.Screen name="import-comptes" options={{ title: 'Importer des comptes' }} />
      <Stack.Screen name="lot-comptes/[id]" options={{ title: 'Rapport d\'import' }} />
    </Stack>
  );
}
