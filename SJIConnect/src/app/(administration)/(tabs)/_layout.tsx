import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { adminPalette } from '@/modules/dashboard/theme/adminTheme';

const tint = (color: unknown, focused: boolean): string =>
  typeof color === 'string' ? color : focused ? adminPalette.brand : adminPalette.muted;

/** Navigation par onglets de l'espace administrateur (composant <Tabs> du cours). */
export default function AdministrationTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: adminPalette.brand,
        tabBarInactiveTintColor: adminPalette.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', paddingBottom: 2 },
        tabBarStyle: {
          backgroundColor: adminPalette.surface,
          borderTopColor: adminPalette.border,
          borderTopWidth: 1,
          paddingTop: 6,
          paddingBottom: 4,
        },
        tabBarIconStyle: { marginTop: 2 },
      }}
    >
      <Tabs.Screen
        name="administration"
        options={{
          title: 'Tableau de bord',
          tabBarLabel: 'Tableau',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} size={22} color={tint(color, focused)} />
          ),
        }}
      />
      <Tabs.Screen
        name="comptes"
        options={{
          title: 'Comptes',
          tabBarLabel: 'Comptes',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'people' : 'people-outline'} size={22} color={tint(color, focused)} />
          ),
        }}
      />
      <Tabs.Screen
        name="audit"
        options={{
          title: 'Journal d\'audit',
          tabBarLabel: 'Audit',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'document-text' : 'document-text-outline'} size={22} color={tint(color, focused)} />
          ),
        }}
      />
      <Tabs.Screen
        name="configuration"
        options={{
          title: 'Paramètres',
          tabBarLabel: 'Paramètres',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'settings' : 'settings-outline'} size={22} color={tint(color, focused)} />
          ),
        }}
      />
      {/* Profil accessible depuis l'onglet Paramètres, sans cinquième onglet dans la barre. */}
      <Tabs.Screen name="profil-admin" options={{ href: null }} />
    </Tabs>
  );
}
