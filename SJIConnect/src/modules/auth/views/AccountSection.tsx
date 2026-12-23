import { useRouter } from 'expo-router';
import { Alert } from 'react-native';
import { Badge, Button, Card, Row, Text } from '@/core/ui';
import { ROLE_LABELS } from '@/core/types/enums';
import { useProfil, useSession } from '../viewmodels/SessionProvider';

/** Carte de compte + actions communes aux trois rôles : changement de mot de passe et déconnexion. */
export function AccountSection() {
  const profil = useProfil();
  const { logout } = useSession();
  const router = useRouter();
  const confirmLogout = () =>
    Alert.alert('Se déconnecter', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => void logout() },
    ]);
  return (
    <>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text variant="subtitle">{profil.nom}</Text>
          <Badge label={ROLE_LABELS[profil.role]} tone="info" />
        </Row>
        <Text muted>{profil.email}</Text>
      </Card>
      <Button title="Changer mon mot de passe" variant="secondary" onPress={() => router.push('/changer-mot-de-passe')} />
      <Button title="Confidentialité" variant="secondary" onPress={() => router.push('/confidentialite')} />
      <Button title="Se déconnecter" variant="danger" onPress={confirmLogout} />
    </>
  );
}
