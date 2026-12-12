import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cover } from '@/components/cover';
import { Stepper } from '@/components/stepper';
import { Button, Card, Chip } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { publicApi, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { isoDay, shortDay } from '@/lib/format';

/** Figma 04 · Trang chủ. */
export function Home() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const cities = useQuery({ queryKey: ['cities'], queryFn: () => publicApi.GET('/api/v1/catalog/cities').then(unwrap) });
  const [city, setCity] = useState<string>();
  const [offset, setOffset] = useState(14);
  const [nights, setNights] = useState(2);
  const [guests, setGuests] = useState(2);
  const checkIn = isoDay(offset);
  const checkOut = isoDay(offset + nights);

  const search = (slug = city) =>
    router.push({ pathname: '/search', params: { ...(slug ? { city: slug } : {}), checkIn, checkOut, guests: String(guests) } });

  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[styles.hero, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.hello}>Xin chào{user ? `, ${user.fullName?.split(' ').slice(-1)[0]}` : ''} 👋</Text>
        <Text style={styles.title}>Hôm nay bạn muốn vi vu đâu?</Text>
      </View>
      <Card style={styles.search}>
        <Text style={styles.section}>Điểm đến</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
          <Chip label="Tất cả" selected={!city} onPress={() => setCity(undefined)} />
          {(cities.data ?? []).map((c) => (
            <Chip key={c.slug} label={c.name!} selected={city === c.slug} onPress={() => setCity(c.slug)} />
          ))}
        </ScrollView>
        <Stepper label="Nhận phòng" value={shortDay(checkIn)} onMinus={() => setOffset((o) => o - 1)} onPlus={() => setOffset((o) => o + 1)} minusDisabled={offset <= 0} />
        <Stepper label="Số đêm" value={`${nights} đêm · trả phòng ${shortDay(checkOut)}`} onMinus={() => setNights((n) => n - 1)} onPlus={() => setNights((n) => n + 1)} minusDisabled={nights <= 1} plusDisabled={nights >= 30} />
        <Stepper label="Khách" value={`${guests} người lớn`} onMinus={() => setGuests((g) => g - 1)} onPlus={() => setGuests((g) => g + 1)} minusDisabled={guests <= 1} plusDisabled={guests >= 6} />
        <Button title="Tìm kiếm" onPress={() => search()} style={{ marginTop: 8 }} />
      </Card>
      <Text style={[styles.section, { marginHorizontal: 20, marginTop: 24, fontSize: 18 }]}>Điểm đến được yêu thích</Text>
      <View style={styles.grid}>
        {(cities.data ?? []).map((c) => (
          <Pressable key={c.slug} style={styles.dest} onPress={() => search(c.slug)}>
            <Cover scene={c.slug} style={StyleSheet.absoluteFill} />
            <View style={styles.destLabel}>
              <Text style={styles.destName}>{c.name}</Text>
              <Text style={styles.destRegion}>{c.region}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: C.brand, paddingHorizontal: 20, paddingBottom: 64 },
  hello: { color: 'rgba(255,255,255,0.85)', fontSize: 15 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 4 },
  search: { marginHorizontal: 16, marginTop: -44 },
  section: { fontSize: 14, fontWeight: '700', color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, marginTop: 12 },
  dest: { width: '47%', height: 120, borderRadius: R.lg, overflow: 'hidden', justifyContent: 'flex-end' },
  destLabel: { padding: 12, backgroundColor: 'rgba(0,0,0,0.18)' },
  destName: { color: '#fff', fontSize: 16, fontWeight: '800' },
  destRegion: { color: 'rgba(255,255,255,0.85)', fontSize: 11 },
});
