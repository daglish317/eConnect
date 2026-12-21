import { useRouter } from 'expo-router';
import { AsyncBoundary, Badge, Banner, Button, Card, FormSheet, Row, Screen, Text, TextField } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { etatLabel } from '../models/Publication';
import { raisonNonPubliable } from '../services/publicationRules';
import { usePublicationsViewModel } from '../viewmodels/usePublicationsViewModel';

export default function PublicationsScreen() {
  const vm = usePublicationsViewModel();
  const router = useRouter();
  return (
    <Screen onRefresh={vm.etats.reload} refreshing={vm.etats.loading}>
      {vm.message ? <Banner tone="success" message={vm.message} /> : null}
      {vm.error && !vm.retrait ? <Banner tone="danger" message={vm.error} /> : null}
      <AsyncBoundary state={vm.etats} empty={{ when: (d) => d.length === 0, message: 'Aucun semestre. Créez le référentiel académique d\'abord.' }}>
        {(etats) => etats.map((e) => {
          const raison = raisonNonPubliable(e);
          return (
            <Card key={e.semestreId}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="subtitle">{etatLabel(e)}</Text>
                {e.publicationActiveId ? <Badge label="Publié" tone="success" /> : <Badge label="Non publié" tone="neutral" />}
              </Row>
              <Text muted>
                {e.notesValidees} validée(s) · {e.notesEnVerification} en vérification · {e.notesBrouillon} brouillon
              </Text>
              {e.datePublicationActive ? <Text variant="caption" muted>Publié le {formatDateTime(e.datePublicationActive)}</Text> : null}
              {e.nombreRetraits > 0 ? <Text variant="caption" muted>{e.nombreRetraits} retrait(s) antérieur(s) conservé(s) dans l'historique.</Text> : null}
              {!e.publicationActiveId && raison ? <Text variant="caption" color="#9A6200">{raison}</Text> : null}
              <Row style={{ marginTop: 8, flexWrap: 'wrap' }}>
                {e.publicationActiveId ? (
                  <Button title="Retirer la publication" variant="danger" onPress={() => vm.ouvrirRetrait(e)} style={{ flex: 1 }} />
                ) : (
                  <Button title={e.nombreRetraits > 0 ? 'Republier' : 'Publier'} onPress={() => vm.publier(e)} disabled={!!raison} loading={vm.busy} style={{ flex: 1 }} />
                )}
                <Button title="Notes" variant="secondary" style={{ flex: 1 }}
                  onPress={() => router.push({ pathname: '/notes-semestre', params: { semestreId: e.semestreId } })} />
              </Row>
            </Card>
          );
        })}
      </AsyncBoundary>
      <FormSheet visible={!!vm.retrait} title="Retirer la publication" onClose={vm.fermerRetrait}>
        <Banner tone="warning" message="Les étudiants ne verront plus ces résultats et seront notifiés. Corrigez les notes concernées, revalidez-les puis republiez." />
        <TextField label="Motif du retrait" autoCapitalize="sentences" value={vm.motif} onChangeText={vm.setMotif} />
        {vm.error ? <Banner tone="danger" message={vm.error} /> : null}
        <Button title="Confirmer le retrait" variant="danger" onPress={vm.confirmerRetrait} loading={vm.busy} />
        <Button title="Annuler" variant="ghost" onPress={vm.fermerRetrait} />
      </FormSheet>
    </Screen>
  );
}
