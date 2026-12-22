import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/core/ui';
import { adminPalette } from '../theme/adminTheme';

/** En-tête commun aux écrans de l'espace administrateur (sur-titre « ADMINISTRATEUR » + titre). */
export function AdminHeader({ title }: { title: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 12 }]}>
      <Text style={styles.eyebrow}>ADMINISTRATEUR</Text>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 4, paddingBottom: 4 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: adminPalette.brand },
  title: { fontSize: 26, fontWeight: '700', color: adminPalette.ink, letterSpacing: -0.4 },
});
