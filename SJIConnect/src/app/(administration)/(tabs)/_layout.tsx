import { Tabs } from 'expo-router';
import { useTheme } from '@/core/theme/theme';

export default function AdministrationTabs() {
  const t = useTheme();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: t.primary, headerStyle: { backgroundColor: t.surface }, headerTintColor: t.text }}>
      <Tabs.Screen name="administration" options={{ title: 'Accueil', tabBarLabel: 'Accueil' }} />
      <Tabs.Screen name="comptes" options={{ title: 'Comptes', tabBarLabel: 'Comptes' }} />
      <Tabs.Screen name="configuration" options={{ title: 'Configuration', tabBarLabel: 'Config.' }} />
      <Tabs.Screen name="audit" options={{ title: 'Journal d\'audit', tabBarLabel: 'Audit' }} />
      <Tabs.Screen name="profil-admin" options={{ title: 'Mon profil', tabBarLabel: 'Profil' }} />
    </Tabs>
  );
}
