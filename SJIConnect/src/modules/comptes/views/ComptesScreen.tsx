import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Badge, Banner, Button, Card, EmptyState, LoadingView, Row, Screen, Segmented, Text, TextField } from '@/core/ui';
import { ROLE_LABELS } from '@/core/types/enums';
import { AdminHeader } from '@/modules/dashboard/components/AdminHeader';
import { adminPalette } from '@/modules/dashboard/theme/adminTheme';
import { Compte } from '../models/Compte';
import { useComptesViewModel } from '../viewmodels/useComptesViewModel';

const initials = (nom: string) =>
  nom.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('');

/** UC-A-08 : consulter et filtrer les comptes (rôle, statut, recherche), avec pagination. */
export default function ComptesScreen() {
  const vm = useComptesViewModel();
  const router = useRouter();

  return (
    <Screen background={adminPalette.background} onRefresh={vm.reload} refreshing={vm.loading && vm.comptes.length === 0}>
      <AdminHeader title="Comptes" />
      <Row style={styles.searchRow}>
        <TextField
          placeholder="Nom ou e-mail"
          value={vm.recherche}
          onChangeText={vm.setRecherche}
          trailing={<Feather name="search" size={18} color={adminPalette.muted} />}
          style={styles.searchInput}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nouveau compte"
          onPress={() => router.push('/compte-nouveau')}
          style={styles.addButton}
        >
          <Feather name="plus" size={22} color="#FFFFFF" />
        </Pressable>
      </Row>

      <Segmented
        options={[
          { value: 'TOUS', label: 'Tous' },
          { value: 'ETUDIANT', label: 'Étudiants' },
          { value: 'COORDONNATEUR', label: 'Coordonn.' },
          { value: 'ADMINISTRATEUR', label: 'Admins' },
        ]}
        value={vm.filtre.role}
        onChange={(role) => vm.setFiltre({ ...vm.filtre, role })}
      />
      <Segmented
        options={[
          { value: 'TOUS', label: 'Tous' },
          { value: 'ACTIF', label: 'Actifs' },
          { value: 'DESACTIVE', label: 'Désactivés' },
        ]}
        value={vm.filtre.statut}
        onChange={(statut) => vm.setFiltre({ ...vm.filtre, statut })}
      />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/import-comptes')}
        style={styles.importButton}
      >
        <Feather name="upload" size={16} color={adminPalette.brand} />
        <Text style={styles.importLabel}>Importer des comptes</Text>
      </Pressable>

      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
      {!vm.loading && vm.comptes.length === 0 && !vm.error ? (
        <EmptyState message="Aucun compte ne correspond à ces critères." />
      ) : null}

      {vm.comptes.map((compte) => (
        <CompteRow key={compte.id} compte={compte} onPress={() => router.push({ pathname: '/compte/[id]', params: { id: compte.id } })} />
      ))}
      {vm.loading ? <LoadingView /> : null}
      {vm.hasMore && !vm.loading && vm.comptes.length > 0 ? (
        <Button title="Charger plus" variant="secondary" onPress={vm.loadMore} />
      ) : null}
    </Screen>
  );
}

function CompteRow({ compte, onPress }: { compte: Compte; onPress: () => void }) {
  const actif = compte.statut === 'ACTIF';
  return (
    <Card onPress={onPress} style={styles.rowCard}>
      <Row style={styles.row}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(compte.nom)}</Text>
        </View>
        <View style={styles.rowInfo}>
          <Text style={styles.rowName} numberOfLines={1}>{compte.nom}</Text>
          <Text style={styles.rowRole} numberOfLines={1}>{ROLE_LABELS[compte.role]}</Text>
        </View>
        <Badge
          label={actif ? 'Actif' : 'Désactivé'}
          tone={actif ? 'success' : 'danger'}
        />
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  searchRow: { alignItems: 'flex-end', gap: 8 },
  searchInput: { flex: 1, backgroundColor: adminPalette.surface, borderColor: adminPalette.border, borderRadius: 12 },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: adminPalette.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importButton: {
    backgroundColor: adminPalette.surface,
    borderWidth: 1,
    borderColor: adminPalette.border,
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  importLabel: { fontSize: 14, fontWeight: '600', color: adminPalette.brand },
  rowCard: { padding: 12, borderRadius: 12 },
  row: { alignItems: 'center', gap: 12 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: adminPalette.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700', color: adminPalette.brand },
  rowInfo: { flex: 1, gap: 2 },
  rowName: { fontSize: 15, fontWeight: '600', color: adminPalette.ink },
  rowRole: { fontSize: 12, color: adminPalette.muted },
});
