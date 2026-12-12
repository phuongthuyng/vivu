import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, R } from '@/constants/theme';

/** Cross-platform +/- control; avoids a native date-picker dependency for day offsets, nights and guests. */
export function Stepper({ label, value, onMinus, onPlus, minusDisabled, plusDisabled }: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
  minusDisabled?: boolean;
  plusDisabled?: boolean;
}) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
      <Btn text="−" onPress={onMinus} disabled={minusDisabled} label={`Giảm ${label}`} />
      <Btn text="+" onPress={onPlus} disabled={plusDisabled} label={`Tăng ${label}`} />
    </View>
  );
}

function Btn({ text, onPress, disabled, label }: { text: string; onPress: () => void; disabled?: boolean; label: string }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} disabled={disabled} style={[styles.btn, disabled && { opacity: 0.35 }]}>
      <Text style={styles.btnText}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  label: { fontSize: 12, color: C.inkSecondary, fontWeight: '600' },
  value: { fontSize: 16, color: C.ink, fontWeight: '700', marginTop: 2 },
  btn: { width: 38, height: 38, borderRadius: R.full, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 20, color: C.inkBrand, fontWeight: '700' },
});
