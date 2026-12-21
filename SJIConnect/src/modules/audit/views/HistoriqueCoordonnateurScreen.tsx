import { useState } from 'react';
import { AsyncBoundary, Badge, Card, Row, Screen, Segmented, Text } from '@/core/ui';
import { formatDateTime } from '@/core/utils/format';
import { useAsync } from '@/core/hooks/useAsync';
import { useRouter } from 'expo-router';
import { importNotesService } from '@/modules/imports/services/ImportNotesService';
import { StatutLotBadge } from '@/modules/imports/views/lotUi';
import { publicationService } from '@/modules/publications/services/PublicationService';
import { AuditList } from './AuditList';

type Onglet = 'importations' | 'modifications' | 'publications';

/** UC-C-23 / C-24 / C-25 : historiques accessibles au coordonnateur (périmètre : imports, notes, publications). */
export default function HistoriqueCoordonnateurScreen() {
  const [onglet, setOnglet] = useState<Onglet>('importations');
  const router = useRouter();
  const lots = useAsync(() => importNotesService.listerLots(), []);
  const publications = useAsync(() => publicationService.listerHistorique(), []);
  return (
    <Screen>
      <Segmented
        options={[{ value: 'importations', label: 'Importations' }, { value: 'modifications', label: 'Modifications' }, { value: 'publications', label: 'Publications' }]}
        value={onglet} onChange={setOnglet}
      />
      {onglet === 'importations' ? (
        <AsyncBoundary state={lots} empty={{ when: (d) => d.length === 0, message: 'Aucun import.' }}>
          {(items) => items.map((l) => (
            <Card key={l.id} onPress={() => router.push({ pathname: '/lot/[id]', params: { id: l.id } })}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>{l.nomFichier}</Text>
                <StatutLotBadge lot={l} />
              </Row>
              <Text muted>{formatDateTime(l.dateImport)} · {l.auteurNom ?? '—'}</Text>
              <Text variant="caption" muted>{l.nombreReussies} réussie(s), {l.nombreErreurs} erreur(s)</Text>
            </Card>
          ))}
        </AsyncBoundary>
      ) : null}
      {onglet === 'modifications' ? (
        <AuditList types={['MODIFICATION_NOTE', 'VALIDATION_NOTES', 'LANCEMENT_VERIFICATION']} />
      ) : null}
      {onglet === 'publications' ? (
        <AsyncBoundary state={publications} empty={{ when: (d) => d.length === 0, message: 'Aucune publication.' }}>
          {(items) => items.map((p) => (
            <Card key={p.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="subtitle">{p.semestreLabel}</Text>
                <Badge label={p.statut === 'ACTIVE' ? 'Active' : 'Retirée'} tone={p.statut === 'ACTIVE' ? 'success' : 'neutral'} />
              </Row>
              <Text muted>Publiée le {formatDateTime(p.datePublication)} par {p.auteurNom}</Text>
              {p.dateRetrait ? <Text variant="caption" muted>Retirée le {formatDateTime(p.dateRetrait)}{p.motifRetrait ? ` — ${p.motifRetrait}` : ''}</Text> : null}
            </Card>
          ))}
        </AsyncBoundary>
      ) : null}
    </Screen>
  );
}
