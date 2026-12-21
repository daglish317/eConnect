import { useState } from 'react';
import { Screen, Segmented, Text } from '@/core/ui';
import { CATEGORIES, CategorieAudit } from '../models/Audit';
import { AuditList } from './AuditList';

/** UC-A-13 : journal d'audit global (administrateur). */
export default function AuditScreen() {
  const [cat, setCat] = useState<CategorieAudit>('TOUT');
  return (
    <Screen>
      <Text muted>Journal en lecture seule. Aucune adresse IP ni information d'appareil n'est conservée.</Text>
      <Segmented
        options={(Object.keys(CATEGORIES) as CategorieAudit[]).map((k) => ({ value: k, label: CATEGORIES[k].label }))}
        value={cat} onChange={setCat}
      />
      <AuditList key={cat} types={CATEGORIES[cat].types} />
    </Screen>
  );
}
