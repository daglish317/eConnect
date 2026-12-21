import { Switch } from 'react-native';
import { Banner, Card, Row, Screen, Text } from '@/core/ui';
import { usePreferencesViewModel } from '../viewmodels/usePreferencesViewModel';

/** UC-E-20 : préférences de notification. */
export default function PreferencesScreen() {
  const vm = usePreferencesViewModel();
  return (
    <Screen>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="subtitle" style={{ flex: 1 }}>Notifications push</Text>
          <Switch value={vm.pushActive} onValueChange={vm.basculer} disabled={vm.busy} accessibilityLabel="Recevoir les notifications push" />
        </Row>
        <Text muted>
          Recevez une alerte sur votre téléphone lorsque de nouveaux résultats sont publiés. Les notifications restent toujours consultables dans l'application.
        </Text>
      </Card>
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
    </Screen>
  );
}
