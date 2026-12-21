import { useRouter } from 'expo-router';
import { Banner, Button, Card, Row, Screen, SectionTitle, Text } from '@/core/ui';
import { NOTES_SCHEMA } from '../schemas/notesSchema';
import { useImportNotesViewModel } from '../viewmodels/useImportNotesViewModel';

export default function ImportNotesScreen() {
  const vm = useImportNotesViewModel();
  const router = useRouter();
  return (
    <Screen>
      <Card>
        <Text variant="subtitle">Colonnes attendues</Text>
        <Text muted>{NOTES_SCHEMA.columns.map((c) => c.label).join(' · ')}</Text>
        <Text variant="caption" muted>
          Formats CSV (séparateur , ou ;) ou Excel. Notes de 0 à 20, virgule ou point décimal. Semestre : S1 ou S2. Type : CONTROLE_CONTINU, EXAMEN, TP ou AUTRE.
        </Text>
      </Card>
      <Button title="Choisir un fichier CSV / Excel" onPress={vm.choisirFichier} loading={vm.picking} variant="secondary" />
      {vm.error ? <Banner tone="danger" message={vm.error} /> : null}

      {vm.prepared ? (
        <>
          <SectionTitle>Aperçu avant import</SectionTitle>
          <Card>
            <Text variant="subtitle">{vm.prepared.file.name}</Text>
            <Text>{vm.prepared.rows.length} ligne(s) de données · format {vm.prepared.format}</Text>
            {vm.prepared.ignoredColumns.length ? <Text variant="caption" muted>Colonnes ignorées : {vm.prepared.ignoredColumns.join(', ')}</Text> : null}
            {vm.prepared.rows.slice(0, 3).map((r) => (
              <Text key={r.numero_ligne} variant="caption" muted>
                L{r.numero_ligne} · {String(r.matricule)} · {String(r.code_matiere)} · {String(r.libelle_evaluation)} · {String(r.valeur)}
              </Text>
            ))}
          </Card>
          <Banner tone="info" message="Les lignes valides sont enregistrées en brouillon ; les lignes erronées sont rejetées et listées dans le rapport. Rien n'est visible des étudiants avant validation et publication." />
          <Row>
            <Button title="Annuler" variant="ghost" onPress={vm.annuler} style={{ flex: 1 }} disabled={vm.importing} />
            <Button
              title={vm.progress ? `Import… ${vm.progress.done}/${vm.progress.total}` : 'Lancer l\'import'}
              onPress={vm.importer} loading={vm.importing} style={{ flex: 1 }}
            />
          </Row>
        </>
      ) : null}

      {vm.lotId ? (
        <Card>
          <Text variant="subtitle">Import terminé</Text>
          <Text muted>Consultez le rapport, corrigez les notes puis lancez la vérification.</Text>
          <Button title="Ouvrir le lot" onPress={() => router.push({ pathname: '/lot/[id]', params: { id: vm.lotId! } })} />
        </Card>
      ) : null}
    </Screen>
  );
}
