import { Tabs } from 'expo-router';
import { useTheme } from '@/core/theme/theme';

export default function EtudiantTabs() {
  const t = useTheme();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: t.primary, headerStyle: { backgroundColor: t.surface }, headerTintColor: t.text }}>
      <Tabs.Screen name="accueil" options={{ title: 'Accueil', tabBarLabel: 'Accueil' }} />
      <Tabs.Screen name="resultats" options={{ title: 'Résultats', tabBarLabel: 'Résultats' }} />
      <Tabs.Screen name="notifications" options={{ title: 'Notifications', tabBarLabel: 'Notifications' }} />
      <Tabs.Screen name="profil" options={{ title: 'Mon profil', tabBarLabel: 'Profil' }} />
    </Tabs>
  );
}
