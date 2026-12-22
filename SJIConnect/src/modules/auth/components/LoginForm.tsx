import { useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Banner, Button, Card, Text, TextField } from '@/core/ui';
import { useLoginPalette } from '../theme/loginTheme';
import { useLoginViewModel } from '../viewmodels/useLoginViewModel';

/** UC-E-05 : information affichée via l'API Alert du cours lors d'une demande de réinitialisation. */
function notifyPasswordReset() {
  Alert.alert(
    'Mot de passe oublié',
    'Contactez l’administrateur de votre établissement pour réinitialiser votre accès à SJI Connect.',
    [{ text: 'Compris' }],
  );
}

export function LoginForm({ vm }: { vm: ReturnType<typeof useLoginViewModel> }) {
  const palette = useLoginPalette();
  const [visible, setVisible] = useState(false);

  return (
    <Card style={styles.card}>
      <TextField
        label="E-mail institutionnel"
        placeholder="prenom.nom@sji.edu"
        value={vm.email}
        onChangeText={vm.setEmail}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        editable={!vm.loading}
        error={vm.fieldErrors.email}
        style={[styles.field, { backgroundColor: palette.fieldBg, borderColor: vm.fieldErrors.email ? undefined : palette.border }]}
      />
      <TextField
        label="Mot de passe"
        placeholder="Votre mot de passe"
        value={vm.password}
        onChangeText={vm.setPassword}
        secureTextEntry={!visible}
        autoComplete="password"
        textContentType="password"
        returnKeyType="done"
        editable={!vm.loading}
        error={vm.fieldErrors.password}
        onSubmitEditing={vm.submit}
        style={[styles.field, { backgroundColor: palette.fieldBg, borderColor: vm.fieldErrors.password ? undefined : palette.border }]}
        trailing={(
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => setVisible((current) => !current)}
          >
            <Feather name={visible ? 'eye-off' : 'eye'} size={18} color={palette.muted} />
          </Pressable>
        )}
      />
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
      <Button
        title="Se connecter"
        onPress={vm.submit}
        loading={vm.loading}
        style={[styles.submit, { backgroundColor: palette.brand, borderColor: palette.brand }]}
      />
      <View style={styles.help}>
        <Pressable accessibilityRole="button" onPress={notifyPasswordReset} hitSlop={{ top: 6, bottom: 6 }}>
          <Text style={[styles.link, { color: palette.brand }]}>Mot de passe oublié ?</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={notifyPasswordReset} hitSlop={{ top: 6, bottom: 6 }}>
          <Text style={[styles.helpText, { color: palette.muted }]}>Contactez l'administrateur</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0, paddingVertical: 0, gap: 18 },
  field: { minHeight: 50, borderRadius: 12, fontSize: 15 },
  submit: { minHeight: 52, borderRadius: 12, marginTop: 2 },
  help: { alignItems: 'center', gap: 6, marginTop: 2 },
  link: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  helpText: { fontSize: 12, textAlign: 'center' },
});
