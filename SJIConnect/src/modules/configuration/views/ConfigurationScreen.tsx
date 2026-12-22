import { StyleSheet, View } from 'react-native';
import { AsyncBoundary, Banner, Button, Card, Screen, Segmented, Text, TextField } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { AdminHeader } from '@/modules/dashboard/components/AdminHeader';
import { adminPalette } from '@/modules/dashboard/theme/adminTheme';
import { AccountSection } from '@/modules/auth/views/AccountSection';
import { useConfigurationViewModel } from '../viewmodels/useConfigurationViewModel';

export default function ConfigurationScreen() {
  const vm = useConfigurationViewModel();
  return (
    <Screen background={adminPalette.background} onRefresh={vm.config.reload} refreshing={vm.config.loading}>
      <AdminHeader title="Paramètres" />
      <AsyncBoundary state={vm.config}>
        {(config) => (
          <>
            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Domaine institutionnel</Text>
              <TextField
                placeholder="@saintjeaningenieur.org"
                value={vm.domaine ? `@${vm.domaine}` : ''}
                onChangeText={(value) => vm.setDomaine(value.replace(/^@+/, ''))}
                keyboardType="url"
                autoCapitalize="none"
                style={styles.domainInput}
              />
              <Text style={styles.caption}>
                Seules les adresses de ce domaine peuvent être utilisées (UC-A-09).
              </Text>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Consultation hors ligne</Text>
              <Segmented
                options={[
                  { value: 'AUTORISEE', label: 'Autorisée pour les étudiants' },
                  { value: 'INTERDITE', label: 'Interdite' },
                ]}
                value={vm.politique}
                onChange={vm.setPolitique}
              />
              <Text style={styles.caption}>
                Autorisée : les étudiants peuvent relire leurs résultats synchronisés sans connexion (UC-A-11).
              </Text>
            </Card>

            {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
            {vm.saved ? <Banner tone="success" message="Configuration enregistrée." /> : null}
            <Button title="Enregistrer les paramètres" onPress={vm.save} loading={vm.saving} />

            <Text style={styles.caption}>
              Dernière modification : {formatDateTime(config.dateModification)}
              {config.modifieParNom ? ` par ${config.modifieParNom}` : ''}
            </Text>

            <View style={styles.accountSection}>
              <Text style={styles.cardTitle}>Mon compte</Text>
              <AccountSection />
            </View>
          </>
        )}
      </AsyncBoundary>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: adminPalette.surface, borderRadius: 12, borderColor: adminPalette.border, padding: 16, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: adminPalette.ink },
  domainInput: { fontSize: 20, fontWeight: '700', color: adminPalette.ink, backgroundColor: adminPalette.background, borderColor: adminPalette.border, borderRadius: 10 },
  caption: { fontSize: 12, lineHeight: 18, color: adminPalette.muted },
  accountSection: { gap: 10, marginTop: 12 },
});
