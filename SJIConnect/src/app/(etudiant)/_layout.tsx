import { Stack } from 'expo-router';
import { usePushRegistration } from '@/modules/appareils/viewmodels/usePushRegistration';
import { useNotificationNavigation } from '@/modules/notifications/viewmodels/useNotificationNavigation';
import { ResultatsProvider } from '@/modules/resultats/viewmodels/ResultatsProvider';

export default function EtudiantLayout() {
  usePushRegistration(true);
  useNotificationNavigation(true);
  return (
    <ResultatsProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ue/[programmationId]" options={{ title: 'Détail de l\'UE' }} />
        <Stack.Screen name="historique" options={{ title: 'Historique des résultats' }} />
        <Stack.Screen name="preferences" options={{ title: 'Préférences de notification' }} />
      </Stack>
    </ResultatsProvider>
  );
}
