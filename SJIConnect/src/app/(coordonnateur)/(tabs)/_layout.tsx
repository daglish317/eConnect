import { Tabs } from 'expo-router';
import { useTheme } from '@/core/theme/theme';

export default function CoordonnateurTabs() {
  const t = useTheme();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: t.primary, headerStyle: { backgroundColor: t.surface }, headerTintColor: t.text }}>
      <Tabs.Screen name="coordonnateur" options={{ title: 'Accueil', tabBarLabel: 'Accueil' }} />
      <Tabs.Screen name="imports" options={{ title: 'Imports de notes', tabBarLabel: 'Imports' }} />
      <Tabs.Screen name="publications" options={{ title: 'Publications', tabBarLabel: 'Publications' }} />
      <Tabs.Screen name="referentiel" options={{ title: 'Référentiel', tabBarLabel: 'Référentiel' }} />
      <Tabs.Screen name="profil-coordonnateur" options={{ title: 'Mon profil', tabBarLabel: 'Profil' }} />
    </Tabs>
  );
}
