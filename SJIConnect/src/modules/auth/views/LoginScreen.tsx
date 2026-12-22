import { ScrollView, StyleSheet, View } from 'react-native';
import { ThemeOverrideContext } from '@/core/theme/theme';
import { Banner, ConnectionBanner, Screen, Text } from '@/core/ui';
import { LoginBrand } from '../components/LoginBrand';
import { LoginForm } from '../components/LoginForm';
import { SecurityFooter } from '../components/SecurityFooter';
import { loginPalette, loginTheme, useLoginPalette } from '../theme/loginTheme';
import { useLoginViewModel } from '../viewmodels/useLoginViewModel';

export default function LoginScreen() {
  const vm = useLoginViewModel();
  const palette = useLoginPalette();

  return (
    <ThemeOverrideContext.Provider value={loginTheme}>
      <Screen background={loginPalette.surface} scroll={false} padded={false}>
        <View style={styles.root}>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <LoginBrand />
            <View style={styles.intro}>
              <Text variant="title" style={[styles.title, { color: palette.ink }]}>Bienvenue</Text>
              <Text style={[styles.subtitle, { color: palette.muted }]}>
                Consultez vos notes et votre parcours académique.
              </Text>
            </View>
            <ConnectionBanner />
            {vm.notice ? <Banner tone="warning" message={vm.notice} /> : null}
            <LoginForm vm={vm} />
          </ScrollView>
          <SecurityFooter />
        </View>
      </Screen>
    </ThemeOverrideContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 48, paddingBottom: 20 },
  scrollView: { flex: 1 },
  scroll: { flexGrow: 1, gap: 24 },
  intro: { gap: 8, marginTop: 4 },
  title: { fontSize: 26, fontWeight: '700' },
  subtitle: { fontSize: 14, lineHeight: 20, maxWidth: 320 },
});
