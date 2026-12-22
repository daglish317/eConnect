import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/core/ui';
import { useLoginPalette } from '../theme/loginTheme';

/** En-tête de la maquette : logo (Image) + nom de l'application (Text). */
export function LoginBrand() {
  const palette = useLoginPalette();
  return (
    <View style={styles.row}>
      <Image
        source={require('../../../../assets/images/login-logo.webp')}
        style={styles.logoImage}
        contentFit="cover"
        accessibilityLabel="Logo SJI Connect"
      />
      <Text variant="subtitle" style={[styles.name, { color: palette.ink }]}>SJI Connect</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logoImage: { width: 48, height: 48, borderRadius: 12 },
  name: { fontSize: 18, fontWeight: '700' },
});
