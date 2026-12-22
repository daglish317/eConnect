import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/core/ui';
import { useLoginPalette } from '../theme/loginTheme';

/** Pied de page de la maquette : icône vectorielle + « Accès sécurisé · SJI Connect v1.0 ». */
export function SecurityFooter() {
  const palette = useLoginPalette();
  return (
    <View style={styles.footer}>
      <Feather name="lock" size={12} color={palette.muted} />
      <Text variant="caption" muted>Accès sécurisé</Text>
      <Text variant="caption" muted>·</Text>
      <Text variant="caption" muted>SJI Connect v1.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 24 },
});
