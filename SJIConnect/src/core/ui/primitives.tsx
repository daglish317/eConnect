import { ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleProp, Text as RNText, TextInput,
  TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, spacing, useTheme } from '../theme/theme';

/* ---------- Texte ---------- */
type TextVariant = 'title' | 'subtitle' | 'body' | 'caption' | 'label';
const sizes: Record<TextVariant, TextStyle> = {
  title: { fontSize: 22, fontWeight: '700' },
  subtitle: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15 },
  caption: { fontSize: 12 },
  label: { fontSize: 13, fontWeight: '600' },
};
export function Text({ variant = 'body', muted, color, style, children, numberOfLines, selectable }: {
  variant?: TextVariant; muted?: boolean; color?: string; style?: StyleProp<TextStyle>;
  children: ReactNode; numberOfLines?: number; selectable?: boolean;
}) {
  const t = useTheme();
  return (
    <RNText numberOfLines={numberOfLines} selectable={selectable} style={[sizes[variant], { color: color ?? (muted ? t.muted : t.text) }, style]}>
      {children}
    </RNText>
  );
}

/* ---------- Écran ---------- */
export function Screen({ children, scroll = true, refreshing, onRefresh, padded = true, background }: {
  children: ReactNode; scroll?: boolean; refreshing?: boolean; onRefresh?: () => void; padded?: boolean; background?: string;
}) {
  const t = useTheme();
  const pad = padded ? { padding: spacing.lg, gap: spacing.md } : undefined;
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: background ?? t.background }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ flexGrow: 1 }, pad]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

/* ---------- Carte & ligne ---------- */
export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const t = useTheme();
  const base: ViewStyle = {
    backgroundColor: t.surface, borderRadius: radius.md, borderWidth: 1, borderColor: t.border,
    padding: spacing.lg, gap: spacing.xs,
  };
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  ) : (
    <View style={[base, style]}>{children}</View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text variant="label" muted style={{ textTransform: 'uppercase', marginTop: spacing.sm }}>{children}</Text>;
}

/* ---------- Boutons ---------- */
export function Button({ title, onPress, variant = 'primary', loading, disabled, style }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const palette = {
    primary: { bg: t.primary, fg: t.primaryText, border: t.primary },
    secondary: { bg: t.surface, fg: t.primary, border: t.primary },
    danger: { bg: t.danger, fg: '#FFFFFF', border: t.danger },
    ghost: { bg: 'transparent', fg: t.primary, border: 'transparent' },
  }[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled: !!inactive }} disabled={inactive} onPress={onPress}
      style={({ pressed }) => [{
        backgroundColor: palette.bg, borderColor: palette.border, borderWidth: 1, borderRadius: radius.sm,
        paddingVertical: 12, paddingHorizontal: spacing.lg, alignItems: 'center', justifyContent: 'center',
        opacity: inactive ? 0.5 : pressed ? 0.8 : 1, minHeight: 46,
      }, style]}
    >
      {loading ? <ActivityIndicator color={palette.fg} /> : <RNText style={{ color: palette.fg, fontWeight: '600', fontSize: 15 }}>{title}</RNText>}
    </Pressable>
  );
}

/* ---------- Champ de saisie ---------- */
export function TextField({ label, error, hint, trailing, ...props }: TextInputProps & {
  label?: string; error?: string | null; hint?: string; trailing?: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      {label ? <Text variant="label">{label}</Text> : null}
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={t.muted}
          autoCapitalize="none"
          {...props}
          style={[{
            borderWidth: 1, borderColor: error ? t.danger : t.border, borderRadius: radius.sm, paddingHorizontal: 12,
            paddingRight: trailing ? 44 : 12, paddingVertical: 10, fontSize: 15, color: t.text, backgroundColor: t.surface,
          }, props.style]}
        />
        {trailing ? (
          <View style={{ position: 'absolute', right: 10, top: 0, bottom: 0, justifyContent: 'center' }}>
            {trailing}
          </View>
        ) : null}
      </View>
      {error ? <Text variant="caption" color={t.danger}>{error}</Text> : hint ? <Text variant="caption" muted>{hint}</Text> : null}
    </View>
  );
}

/* ---------- Étiquette, bandeau ---------- */
type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';
export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const t = useTheme();
  const map = {
    neutral: [t.border, t.text], success: [t.successBg, t.success], warning: [t.warningBg, t.warning],
    danger: [t.dangerBg, t.danger], info: [t.infoBg, t.info],
  }[tone];
  return (
    <View style={{ backgroundColor: map[0], borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <RNText style={{ color: map[1], fontSize: 12, fontWeight: '600' }}>{label}</RNText>
    </View>
  );
}

export function Banner({ message, tone = 'info', action }: { message: string; tone?: Tone; action?: { label: string; onPress: () => void } }) {
  const t = useTheme();
  const map = {
    neutral: [t.border, t.text], success: [t.successBg, t.success], warning: [t.warningBg, t.warning],
    danger: [t.dangerBg, t.danger], info: [t.infoBg, t.info],
  }[tone];
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: map[0], borderRadius: radius.sm, padding: spacing.md, gap: 6 }}>
      <RNText style={{ color: map[1], fontSize: 14 }}>{message}</RNText>
      {action ? (
        <Pressable onPress={action.onPress} accessibilityRole="button">
          <RNText style={{ color: map[1], fontWeight: '700', fontSize: 14 }}>{action.label}</RNText>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------- États ---------- */
export function LoadingView({ label = 'Chargement…' }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={{ padding: spacing.xl, alignItems: 'center', gap: spacing.sm }}>
      <ActivityIndicator color={t.primary} />
      <Text muted>{label}</Text>
    </View>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <View style={{ padding: spacing.xl, alignItems: 'center' }}><Text muted style={{ textAlign: 'center' }}>{message}</Text></View>;
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ gap: spacing.md }}>
      <Banner tone="danger" message={message} />
      {onRetry ? <Button title="Réessayer" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

/** Affiche chargement / erreur / vide / contenu selon l'état d'une ressource. */
export function AsyncBoundary<T>({ state, empty, children }: {
  state: { data: T | undefined; loading: boolean; error: { message: string } | null; reload: () => Promise<void> };
  empty?: { when: (d: T) => boolean; message: string };
  children: (data: T) => ReactNode;
}) {
  if (state.loading && state.data === undefined) return <LoadingView />;
  if (state.error && state.data === undefined) return <ErrorView message={state.error.message} onRetry={() => void state.reload()} />;
  if (state.data === undefined) return null;
  if (empty?.when(state.data)) return <EmptyState message={empty.message} />;
  return <>{children(state.data)}</>;
}
