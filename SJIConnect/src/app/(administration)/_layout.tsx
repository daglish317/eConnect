import { Stack } from 'expo-router';
import { ThemeOverrideContext } from '@/core/theme/theme';
import { adminPalette, adminTheme } from '@/modules/dashboard/theme/adminTheme';

export default function AdministrationLayout() {
  return (
    <ThemeOverrideContext.Provider value={adminTheme}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: adminPalette.surface },
          headerTintColor: adminPalette.ink,
          headerTitleStyle: { fontWeight: '600' },
          contentStyle: { backgroundColor: adminPalette.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="compte-nouveau" options={{ title: 'Nouveau compte' }} />
        <Stack.Screen name="compte/[id]" options={{ title: 'Compte' }} />
        <Stack.Screen name="import-comptes" options={{ title: 'Importer des comptes' }} />
        <Stack.Screen name="lot-comptes/[id]" options={{ title: 'Rapport d\'import' }} />
      </Stack>
    </ThemeOverrideContext.Provider>
  );
}
