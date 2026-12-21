import { useRouter } from 'expo-router';
import { Badge, Banner, Button, Card, EmptyState, LoadingView, Row, Screen, Segmented, Text, TextField } from '@/core/ui';
import { ROLE_LABELS } from '@/core/types/enums';
import { useComptesViewModel } from '../viewmodels/useComptesViewModel';

export default function ComptesScreen() {
  const vm = useComptesViewModel();
  const router = useRouter();
  return (
    <Screen onRefresh={vm.reload} refreshing={vm.loading && vm.comptes.length === 0}>
      <Row>
        <Button title="Nouveau compte" onPress={() => router.push('/compte-nouveau')} style={{ flex: 1 }} />
        <Button title="Importer" variant="secondary" onPress={() => router.push('/import-comptes')} style={{ flex: 1 }} />
      </Row>
      <TextField label="Rechercher" placeholder="Nom ou e-mail" value={vm.recherche} onChangeText={vm.setRecherche} />
      <Segmented
        options={[{ value: 'TOUS', label: 'Tous rôles' }, { value: 'ETUDIANT', label: 'Étudiants' }, { value: 'COORDONNATEUR', label: 'Coordonnateurs' }, { value: 'ADMINISTRATEUR', label: 'Admins' }]}
        value={vm.filtre.role} onChange={(role) => vm.setFiltre({ ...vm.filtre, role })}
      />
      <Segmented
        options={[{ value: 'TOUS', label: 'Tous statuts' }, { value: 'ACTIF', label: 'Actifs' }, { value: 'DESACTIVE', label: 'Désactivés' }]}
        value={vm.filtre.statut} onChange={(statut) => vm.setFiltre({ ...vm.filtre, statut })}
      />
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
      {!vm.loading && vm.comptes.length === 0 && !vm.error ? <EmptyState message="Aucun compte ne correspond à ces critères." /> : null}
      {vm.comptes.map((c) => (
        <Card key={c.id} onPress={() => router.push({ pathname: '/compte/[id]', params: { id: c.id } })}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{c.nom}</Text>
            <Badge label={c.statut === 'ACTIF' ? 'Actif' : 'Désactivé'} tone={c.statut === 'ACTIF' ? 'success' : 'danger'} />
          </Row>
          <Text muted>{c.email}</Text>
          <Text variant="caption" muted>{ROLE_LABELS[c.role]}{c.matricule ? ` · ${c.matricule}` : ''}</Text>
        </Card>
      ))}
      {vm.loading ? <LoadingView /> : null}
      {vm.hasMore && !vm.loading && vm.comptes.length > 0 ? <Button title="Charger plus" variant="secondary" onPress={vm.loadMore} /> : null}
    </Screen>
  );
}
