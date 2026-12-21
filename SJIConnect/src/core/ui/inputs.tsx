import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, spacing, useTheme } from '../theme/theme';
import { Button, Row, Text } from './primitives';

/** Contrôle segmenté (filtres, choix de rôle…). */
export function Segmented<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => onChange(o.value)}
            style={{
              paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1,
              borderColor: active ? t.primary : t.border, backgroundColor: active ? t.primary : t.surface,
            }}
          >
            <Text variant="label" color={active ? t.primaryText : t.text}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Liste déroulante modale (année, semestre, matière…). */
export function SelectField<T extends string>({ label, options, value, onChange, placeholder = 'Choisir…' }: {
  label: string; options: { value: T; label: string }[]; value: T | undefined; onChange: (v: T) => void; placeholder?: string;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <View style={{ gap: 4 }}>
      <Text variant="label">{label}</Text>
      <Pressable
        accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)}
        style={{ borderWidth: 1, borderColor: t.border, borderRadius: radius.sm, padding: 12, backgroundColor: t.surface }}
      >
        <Text color={current ? t.text : t.muted}>{current?.label ?? placeholder}</Text>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: t.background }}>
          <View style={{ padding: spacing.lg, gap: spacing.md, flex: 1 }}>
            <Text variant="subtitle">{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(o) => o.value}
              ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.border }} />}
              ListEmptyComponent={<Text muted>Aucun choix disponible.</Text>}
              renderItem={({ item }) => (
                <Pressable onPress={() => { onChange(item.value); setOpen(false); }} style={{ paddingVertical: 14 }}>
                  <Text color={item.value === value ? t.primary : t.text} style={{ fontWeight: item.value === value ? '700' : '400' }}>
                    {item.label}
                  </Text>
                </Pressable>
              )}
            />
            <Button title="Fermer" variant="secondary" onPress={() => setOpen(false)} />
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

/** Fenêtre modale de formulaire. */
export function FormSheet({ visible, title, onClose, children }: {
  visible: boolean; title: string; onClose: () => void; children: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: t.background }}>
        <FlatList
          data={[0]}
          keyExtractor={() => 'form'}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
          ListHeaderComponent={<Row style={{ justifyContent: 'space-between' }}><Text variant="title">{title}</Text></Row>}
          renderItem={() => <View style={{ gap: spacing.md }}>{children}</View>}
        />
      </SafeAreaView>
    </Modal>
  );
}
