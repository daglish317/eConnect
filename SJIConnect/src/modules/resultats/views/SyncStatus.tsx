import { useConnectivity } from '@/core/connectivity/ConnectivityProvider';
import { Banner, Button, Card, Text } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { useResultats } from '../viewmodels/ResultatsProvider';

/** UC-E-23 (date de dernière synchronisation), UC-E-24 (connexion nécessaire), UC-E-25 (synchronisation manuelle). */
export function SyncStatus({ compact }: { compact?: boolean }) {
  const { charges, loading, synchroniser } = useResultats();
  const { isOnline } = useConnectivity();
  const horsLigne = charges?.source === 'CACHE';
  return (
    <>
      {horsLigne ? (
        <Banner tone="warning" message="Vous consultez des résultats enregistrés sur cet appareil. Connectez-vous à Internet pour obtenir les nouveautés (nouveaux résultats, corrections)." />
      ) : null}
      {!compact ? (
        <Card>
          <Text variant="label">Synchronisation</Text>
          <Text muted>Dernière synchronisation : {charges ? formatDateTime(charges.snapshot.synchroniseLe) : '—'}</Text>
          <Text variant="caption" muted>
            {charges?.snapshot.politiqueHorsLigne === 'AUTORISEE'
              ? 'La consultation hors ligne est autorisée par l\'établissement.'
              : 'La consultation hors ligne est désactivée par l\'établissement : une connexion est requise.'}
          </Text>
          <Button title={isOnline ? 'Synchroniser maintenant' : 'Connexion requise'} variant="secondary" onPress={() => void synchroniser()} disabled={!isOnline} loading={loading} />
        </Card>
      ) : null}
    </>
  );
}
