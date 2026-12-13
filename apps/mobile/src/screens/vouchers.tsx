import { useQuery } from '@tanstack/react-query';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { Loading } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { publicApi, unwrap } from '@/lib/api';

/** Figma 48 · Ví voucher. Codes are entered at checkout. */
export function Vouchers() {
  const q = useQuery({ queryKey: ['vouchers'], queryFn: () => publicApi.GET('/api/v1/vouchers').then(unwrap) });
  if (q.isPending) return <Loading />;
  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      {(q.data ?? []).map((v, i) => (
        <View key={v.code} style={styles.card}>
          <View style={[styles.stub, { backgroundColor: [C.accent, C.brand, C.brandStrong][i % 3] }]}>
            <Icon name="gift" size={24} color="#fff" />
            <Text style={styles.big}>{v.discountType === 'PERCENT' ? `-${v.discountValue}%` : `-${Math.round((v.discountValue ?? 0) / 1000)}K`}</Text>
          </View>
          <View style={{ flex: 1, padding: 12, gap: 4 }}>
            <Text style={styles.name}>{v.title}</Text>
            <Text style={styles.muted}>{v.description}</Text>
            <View style={styles.code}><Text style={styles.codeText}>{v.code}</Text></View>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  stub: { width: 92, alignItems: 'center', justifyContent: 'center', gap: 4 },
  big: { color: '#fff', fontSize: 18, fontWeight: '800' },
  name: { fontSize: 15, fontWeight: '700', color: C.ink },
  muted: { fontSize: 12, color: C.inkSecondary },
  code: { alignSelf: 'flex-start', backgroundColor: C.surfaceAlt, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, marginTop: 4 },
  codeText: { fontWeight: '800', color: C.inkBrand, letterSpacing: 0.5 },
});
