import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { C, R } from '@/constants/theme';
import { STATUS } from '@/lib/format';

export function Button({ title, onPress, variant = 'primary', loading, disabled, style }: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'accent' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const v = variants[variant];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [styles.button, { backgroundColor: v.bg, borderColor: v.border, opacity: pressed || disabled ? 0.7 : 1 }, style]}>
      {loading ? <ActivityIndicator color={v.fg} /> : <Text style={[styles.buttonText, { color: v.fg }]}>{title}</Text>}
    </Pressable>
  );
}

const variants = {
  primary: { bg: C.brand, fg: '#fff', border: C.brand },
  accent: { bg: C.accent, fg: '#fff', border: C.accent },
  secondary: { bg: C.surface, fg: C.inkBrand, border: C.brand },
  danger: { bg: C.surface, fg: C.inkDanger, border: C.inkDanger },
};

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={C.inkTertiary} style={[styles.input, error ? { borderColor: C.inkDanger } : null]} {...props} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  const s = STATUS[status ?? ''] ?? { label: status ?? '–', bg: C.surfaceAlt, fg: C.inkSecondary };
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.badgeText, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, selected && { backgroundColor: C.brand, borderColor: C.brand }]}>
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Message({ tone = 'danger', children }: { tone?: 'danger' | 'success' | 'info'; children: ReactNode }) {
  const bg = tone === 'danger' ? C.dangerSubtle : tone === 'success' ? C.successSubtle : C.brandSubtle;
  const fg = tone === 'danger' ? C.inkDanger : tone === 'success' ? C.inkSuccess : C.inkBrand;
  return (
    <View style={[styles.message, { backgroundColor: bg }]}>
      <Text style={{ color: fg, fontSize: 14 }}>{children}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={C.brand} size="large" />
    </View>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: R.md, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center', borderWidth: 1 },
  buttonText: { fontSize: 16, fontWeight: '700' },
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 16 },
  label: { fontSize: 13, fontWeight: '600', color: C.inkSecondary },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.ink, backgroundColor: C.surface },
  error: { fontSize: 12, color: C.inkDanger },
  badge: { borderRadius: R.full, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  badgeText: { fontSize: 12, fontWeight: '700' },
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.full, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontSize: 14, fontWeight: '600', color: C.ink },
  message: { borderRadius: R.md, padding: 12 },
});
