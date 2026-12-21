import { Stack } from 'expo-router';

export default function CoordonnateurLayout() {
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="import-notes" options={{ title: 'Importer des notes' }} />
      <Stack.Screen name="lot/[id]" options={{ title: 'Lot d\'import' }} />
      <Stack.Screen name="notes-semestre" options={{ title: 'Notes du semestre' }} />
      <Stack.Screen name="annees" options={{ title: 'Années académiques' }} />
      <Stack.Screen name="semestres" options={{ title: 'Semestres' }} />
      <Stack.Screen name="matieres" options={{ title: 'Matières / UE' }} />
      <Stack.Screen name="programmations" options={{ title: 'Programmations' }} />
      <Stack.Screen name="historique-coordonnateur" options={{ title: 'Historiques' }} />
    </Stack>
  );
}
