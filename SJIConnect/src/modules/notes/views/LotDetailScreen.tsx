import { useLocalSearchParams } from 'expo-router';
import { Banner, Button, Card, EmptyState, LoadingView, Row, Screen, Segmented, Text } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { MOTIF_LABELS } from '@/modules/imports/models/Import';
import { StatutLotBadge, StatutTraitementBadge } from '@/modules/imports/views/lotUi';
import { useLotDetailViewModel } from '../viewmodels/useLotDetailViewModel';
import { NoteCard } from './NoteCard';
import { NoteEditSheet } from './NoteEditSheet';

export default function LotDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useLotDetailViewModel(id);
  const lot = vm.lot.data;

  return (
    <Screen onRefresh={vm.reloadAll} refreshing={vm.lot.loading}>
      {!lot ? <LoadingView /> : (
        <>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{lot.nomFichier}</Text>
              <StatutLotBadge lot={lot} />
            </Row>
            <Text muted>{formatDateTime(lot.dateImport)} · {lot.formatFichier}</Text>
            <Text>{lot.nombreLignes} ligne(s) · {lot.nombreReussies} importée(s) · {lot.nombreErreurs} erreur(s)</Text>
            <StatutTraitementBadge lot={lot} />
          </Card>

          {vm.message ? <Banner tone={vm.message.tone} message={vm.message.text} /> : null}
          {vm.error && !vm.editing ? <Banner tone="danger" message={vm.error} /> : null}
          {lot.nombreErreurs > 0 && lot.statutLot !== 'VALIDE' ? (
            <Banner tone="warning" message={`${lot.nombreErreurs} ligne(s) rejetée(s) : elles ne seront pas dans les notes validées. Corrigez le fichier et réimportez-les si nécessaire.`} />
          ) : null}

          <Row>
            {vm.peutVerifier ? <Button title="Lancer la vérification" onPress={vm.verifier} loading={vm.busy} style={{ flex: 1 }} /> : null}
            {vm.peutValider ? <Button title="Valider les notes" onPress={vm.valider} loading={vm.busy} style={{ flex: 1 }} /> : null}
          </Row>
          {vm.peutRejeter ? <Button title="Rejeter ce lot" variant="danger" onPress={vm.rejeter} loading={vm.busy} /> : null}

          <Segmented
            options={[{ value: 'notes', label: `Notes (${vm.notes.data?.length ?? 0})` }, { value: 'erreurs', label: `Erreurs (${vm.erreurs.data?.length ?? 0})` }]}
            value={vm.onglet} onChange={vm.setOnglet}
          />

          {vm.onglet === 'notes' ? (
            (vm.notes.data ?? []).length === 0
              ? <EmptyState message="Aucune note dans ce lot." />
              : (vm.notes.data ?? []).map((n) => (
                <NoteCard key={n.id} note={n} onPress={vm.peutCorriger && n.statut !== 'REJETEE' ? () => { vm.clearError(); vm.setEditing(n); } : undefined} />
              ))
          ) : (
            (vm.erreurs.data ?? []).length === 0
              ? <EmptyState message="Aucune erreur détectée." />
              : (vm.erreurs.data ?? []).map((e) => (
                <Card key={e.id}>
                  <Text variant="subtitle">Ligne {e.numeroLigne} · {e.champConcerne}</Text>
                  <Text color="#B3261E">{MOTIF_LABELS[e.motif]}</Text>
                  {e.donneeBrute ? <Text variant="caption" muted>{e.donneeBrute}</Text> : null}
                </Card>
              ))
          )}
        </>
      )}
      <NoteEditSheet note={vm.editing} error={vm.error} busy={vm.busy} onSave={vm.corriger} onClose={() => vm.setEditing(null)} />
    </Screen>
  );
}
