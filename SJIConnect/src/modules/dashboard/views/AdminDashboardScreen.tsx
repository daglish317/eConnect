import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Banner, LoadingView, Screen, Text } from '@/core/ui';
import { formatRelativeTime } from '@/core/utils/relativeTime';
import { ACTION_SHORT_LABELS } from '@/modules/audit/models/Audit';
import { AdminHeader } from '../components/AdminHeader';
import { adminPalette } from '../theme/adminTheme';
import { useAdminDashboardViewModel } from '../viewmodels/useAdminDashboardViewModel';

const number = new Intl.NumberFormat('fr-FR');
const formatCount = (n: number) => number.format(n);

/** Tableau de bord administrateur : synthèse des accès, répartition par rôle et dernières opérations. */
export default function AdminDashboardScreen() {
  const vm = useAdminDashboardViewModel();
  const router = useRouter();

  return (
    <Screen background={adminPalette.background} scroll={false} padded={false}>
      <View style={styles.container}>
        <AdminHeader title="Tableau de bord" />
        <View style={styles.gap} />
        {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
        {vm.loading && !vm.stats ? <LoadingView label="Chargement du tableau de bord…" /> : null}
        {vm.stats ? (
          <>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>Gestion des accès</Text>
              <View style={styles.heroCountRow}>
                <Text style={styles.heroNumber}>{formatCount(vm.stats.total)}</Text>
                <Text style={styles.heroUnit}>comptes</Text>
              </View>
              <Text style={styles.heroMeta}>
                Dernière mise à jour {vm.miseAJour ? formatRelativeTime(vm.miseAJour) : 'à l’instant'}
              </Text>
            </View>

            <View style={styles.statsCard}>
              <View style={styles.statColumn}>
                <Text style={styles.statNumber}>{formatCount(vm.stats.actifs)}</Text>
                <Text style={styles.statLabel}>Comptes actifs</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statColumn}>
                <Text style={styles.statNumber}>{formatCount(vm.stats.desactives)}</Text>
                <Text style={styles.statLabel}>Désactivés</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Répartition par rôle</Text>
            <View style={styles.rolesCard}>
              <View style={styles.roleColumn}>
                <Text style={styles.statNumber}>{formatCount(vm.stats.etudiants)}</Text>
                <Text style={styles.statLabel}>Étudiants</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.roleColumn}>
                <Text style={styles.statNumber}>{formatCount(vm.stats.coordonnateurs)}</Text>
                <Text style={styles.statLabel}>Coordonn.</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.roleColumn}>
                <Text style={styles.statNumber}>{formatCount(vm.stats.administrateurs)}</Text>
                <Text style={styles.statLabel}>Admins</Text>
              </View>
            </View>

            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Dernières opérations</Text>
              <Pressable accessibilityRole="link" onPress={() => router.push('/audit')}>
                <Text style={styles.seeAll}>Voir tout</Text>
              </Pressable>
            </View>
            <View style={styles.operationsCard}>
              {vm.operations.length === 0 ? (
                <Text style={styles.empty} muted>Aucune opération enregistrée.</Text>
              ) : vm.operations.map((entry, index) => (
                <View
                  key={entry.id}
                  style={[styles.operationRow, index > 0 ? styles.operationSeparator : null]}
                >
                  <Text style={styles.operationTitle}>
                    {ACTION_SHORT_LABELS[entry.typeAction] ?? entry.typeAction}
                  </Text>
                  <Text style={styles.operationMeta} numberOfLines={1}>
                    {entry.acteurNom}{entry.nouvelleValeur ? ` · ${entry.nouvelleValeur}` : ''}
                    {' · '}{formatRelativeTime(entry.dateAction)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : null}
        <View style={styles.bottomSpacer} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  gap: { height: 12 },
  hero: {
    backgroundColor: adminPalette.brand,
    borderRadius: 14,
    padding: 18,
    gap: 6,
  },
  heroLabel: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  heroCountRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  heroNumber: { fontSize: 34, fontWeight: '700', color: '#FFFFFF' },
  heroUnit: { fontSize: 15, fontWeight: '600', color: 'rgba(255,255,255,0.9)' },
  heroMeta: { fontSize: 11, color: 'rgba(255,255,255,0.8)' },
  statsCard: {
    backgroundColor: adminPalette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: adminPalette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    marginTop: -6,
  },
  statColumn: { flex: 1, alignItems: 'center', gap: 4 },
  roleColumn: { flex: 1, alignItems: 'center', gap: 4 },
  statNumber: { fontSize: 24, fontWeight: '700', color: adminPalette.ink },
  statLabel: { fontSize: 12, color: adminPalette.muted },
  statDivider: { width: 1, height: 34, backgroundColor: adminPalette.border },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: adminPalette.ink },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  seeAll: { fontSize: 13, fontWeight: '600', color: adminPalette.brand },
  rolesCard: {
    backgroundColor: adminPalette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: adminPalette.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  operationsCard: {
    backgroundColor: adminPalette.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: adminPalette.border,
    paddingHorizontal: 14,
  },
  operationRow: { paddingVertical: 14, gap: 4 },
  operationSeparator: { borderTopWidth: 1, borderTopColor: adminPalette.border },
  operationTitle: { fontSize: 14, fontWeight: '600', color: adminPalette.ink },
  operationMeta: { fontSize: 12, color: adminPalette.muted },
  empty: { padding: 16, textAlign: 'center' },
  bottomSpacer: { height: 24 },
});
