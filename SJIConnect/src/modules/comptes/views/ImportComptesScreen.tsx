import { useRouter } from 'expo-router';
import { Banner, Button, Card, Row, Screen, Segmented, SectionTitle, Text } from '@/core/ui';
import { comptesSchema } from '../schemas/comptesSchema';
import { useImportComptesViewModel } from '../viewmodels/useImportComptesViewModel';

export default function ImportComptesScreen() {
  const vm = useImportComptesViewModel();
  const router = useRouter();
  return (
    <Screen>
      <Banner tone="info" message="Les comptes administrateurs ne peuvent pas être importés (RG-06)." />
      <Text variant="label">Rôle des comptes à créer</Text>
      <Segmented options={[{ value: 'ETUDIANT', label: 'Étudiants' }, { value: 'COORDONNATEUR', label: 'Coordonnateurs' }]} value={vm.role} onChange={vm.changerRole} />
      <Card>
        <Text variant="subtitle">Colonnes attendues</Text>
        <Text muted>{comptesSchema(vm.role).columns.filter((c) => c.required).map((c) => c.label).join(' · ')}</Text>
      </Card>
      <Button title="Choisir un fichier CSV / Excel" variant="secondary" onPress={vm.choisirFichier} loading={vm.picking} />
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
      {vm.prepared ? (
        <>
          <SectionTitle>Aperçu</SectionTitle>
          <Card>
            <Text variant="subtitle">{vm.prepared.file.name}</Text>
            <Text>{vm.prepared.rows.length} ligne(s) · {vm.prepared.format}</Text>
          </Card>
          <Row>
            <Button title="Annuler" variant="ghost" onPress={vm.annuler} style={{ flex: 1 }} disabled={vm.importing} />
            <Button title="Créer les comptes" onPress={vm.importer} loading={vm.importing} style={{ flex: 1 }} />
          </Row>
        </>
      ) : null}
      {vm.resultat ? (
        <>
          <Banner tone={vm.resultat.erreurs > 0 ? 'warning' : 'success'} message={`${vm.resultat.reussies} compte(s) créé(s), ${vm.resultat.erreurs} ligne(s) rejetée(s).`} />
          {vm.resultat.reussies > 0 ? <Banner tone="info" message="Les identifiants des comptes créés ont été envoyés à leurs adresses e-mail." /> : null}
          {vm.resultat.erreurs > 0 ? <Button title="Voir le rapport d'erreurs" variant="secondary" onPress={() => router.push({ pathname: '/lot-comptes/[id]', params: { id: vm.resultat!.lotId } })} /> : null}
        </>
      ) : null}
    </Screen>
  );
}
