import { useRouter } from 'expo-router';
import { Button, Card, Screen, Text } from '@/core/ui';
import { AccountSection } from '@/modules/auth/views/AccountSection';
import { useResultats } from '../viewmodels/ResultatsProvider';
import { SyncStatus } from './SyncStatus';

export default function ProfilEtudiantScreen() {
  const { charges } = useResultats();
  const router = useRouter();
  const p = charges?.snapshot.profilAcademique;
  return (
    <Screen>
      <AccountSection />
      {p ? (
        <Card>
          <Text variant="label">Profil académique</Text>
          <Text>Matricule : {p.matricule}</Text>
          <Text>Programme : {p.programme}</Text>
          <Text>Niveau : {p.niveau}</Text>
        </Card>
      ) : null}
      <SyncStatus />
      <Button title="Préférences de notification" variant="secondary" onPress={() => router.push('/preferences')} />
      <Button title="Historique de mes résultats" variant="secondary" onPress={() => router.push('/historique')} />
    </Screen>
  );
}
