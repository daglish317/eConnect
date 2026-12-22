import { AsyncBoundary, Banner, Button, Card, Screen, Segmented, Text, TextField } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { useConfigurationViewModel } from '../viewmodels/useConfigurationViewModel';

export default function ConfigurationScreen() {
  const vm = useConfigurationViewModel();
  return (
    <Screen onRefresh={vm.config.reload} refreshing={vm.config.loading}>
      <AsyncBoundary state={vm.config}>
        {(config) => (
          <>
            <Card>
              <Text variant="subtitle">Domaine institutionnel autorisé</Text>
              <Text variant="caption" muted>Seules les adresses de ce domaine peuvent se connecter (UC-A-09).</Text>
              <TextField label="Domaine" value={vm.domaine} onChangeText={vm.setDomaine} keyboardType="url" placeholder="saintjeaningenieur.org" />
            </Card>
            <Card>
              <Text variant="subtitle">Consultation hors ligne</Text>
              <Text variant="caption" muted>
                Autorisée : les étudiants peuvent relire leurs résultats synchronisés sans connexion. Interdite : aucune donnée n'est conservée sur l'appareil (UC-A-11).
              </Text>
              <Segmented
                options={[{ value: 'AUTORISEE', label: 'Autorisée' }, { value: 'INTERDITE', label: 'Interdite' }]}
                value={vm.politique} onChange={vm.setPolitique}
              />
            </Card>
            {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
            {vm.saved ? <Banner tone="success" message="Configuration enregistrée." /> : null}
            <Button title="Enregistrer" onPress={vm.save} loading={vm.saving} />
            <Text variant="caption" muted>
              Dernière modification : {formatDateTime(config.dateModification)}{config.modifieParNom ? ` par ${config.modifieParNom}` : ''}
            </Text>
          </>
        )}
      </AsyncBoundary>
    </Screen>
  );
}
