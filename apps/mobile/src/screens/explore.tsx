import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cover } from '@/components/cover';
import { C, R } from '@/constants/theme';
import { isoDay } from '@/lib/format';

const GUIDES = [
  { scene: 'sa-pa', tag: 'Cẩm nang', title: 'Kinh nghiệm săn mây Sa Pa 3 ngày 2 đêm', city: 'sa-pa' },
  { scene: 'hoi-an', tag: 'Ẩm thực', title: 'Ăn gì ở Hội An: 12 món phải thử', city: 'hoi-an' },
  { scene: 'phu-quoc', tag: 'Biển đảo', title: 'Top 10 bãi biển đẹp nhất Phú Quốc', city: 'phu-quoc' },
  { scene: 'da-lat', tag: 'Lịch trình', title: 'Đà Lạt mùa dã quỳ: 4 ngày cho cặp đôi', city: 'da-lat' },
  { scene: 'ha-long', tag: 'Trải nghiệm', title: 'Ngủ đêm trên vịnh Hạ Long', city: 'ha-long' },
  { scene: 'da-nang', tag: 'Gia đình', title: 'Đà Nẵng cho gia đình có trẻ nhỏ', city: 'da-nang' },
];

/** Figma 31 · Khám phá. */
export function Explore() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, gap: 14 }}>
      <Text style={styles.title}>Khám phá</Text>
      <Text style={styles.sub}>Cẩm nang và cảm hứng cho chuyến đi tiếp theo</Text>
      {GUIDES.map((g) => (
        <Pressable key={g.title} style={styles.card}
          onPress={() => router.push({ pathname: '/search', params: { city: g.city, checkIn: isoDay(14), checkOut: isoDay(16), guests: '2' } })}>
          <View style={{ height: 170 }}><Cover scene={g.scene} /></View>
          <View style={{ padding: 14, gap: 4 }}>
            <Text style={styles.tag}>{g.tag}</Text>
            <Text style={styles.name}>{g.title}</Text>
            <Text style={styles.link}>Xem chỗ ở gợi ý →</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: C.ink },
  sub: { fontSize: 14, color: C.inkSecondary, marginTop: -8 },
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  tag: { fontSize: 11, fontWeight: '800', color: C.inkBrand, textTransform: 'uppercase' },
  name: { fontSize: 17, fontWeight: '700', color: C.ink },
  link: { fontSize: 13, fontWeight: '700', color: C.inkAccent, marginTop: 2 },
});
