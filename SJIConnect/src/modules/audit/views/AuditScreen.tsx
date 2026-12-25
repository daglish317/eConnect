import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { View } from 'react-native';
import { Screen, Segmented, Text } from '@/core/ui';
import { AdminHeader } from '@/modules/dashboard/components/AdminHeader';
import { adminPalette } from '@/modules/dashboard/theme/adminTheme';
import { CATEGORIES, CategorieAudit } from '../models/Audit';
import { AuditList } from './AuditList';

/** UC-A-13 : journal d'audit global (administrateur), en lecture seule (RG-12). */
export default function AuditScreen() {
  const [cat, setCat] = useState<CategorieAudit>('TOUT');
  return (
    <Screen background={adminPalette.background}>
      <AdminHeader title="Journal d'audit" />
      <View style={{
        backgroundColor: adminPalette.brandSoft,
        borderRadius: 12,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
      }}>
        <Feather name="lock" size={16} color={adminPalette.brand} style={{ marginTop: 1 }} />
        <Text style={{ flex: 1, fontSize: 12, lineHeight: 18, color: adminPalette.ink }}>
          Journal en lecture seule. Les événements ne peuvent être ni modifiés ni supprimés.
        </Text>
      </View>
      <Segmented
        options={(Object.keys(CATEGORIES) as CategorieAudit[]).map((k) => ({
          value: k,
          label: k === 'TOUT' ? 'Toutes' : CATEGORIES[k].label,
        }))}
        value={cat}
        onChange={setCat}
      />
      <AuditList key={cat} types={CATEGORIES[cat].types} />
    </Screen>
  );
}
