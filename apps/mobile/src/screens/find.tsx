import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Stepper } from '@/components/stepper';
import { Button, Card, Chip } from '@/components/ui';
import { C } from '@/constants/theme';
import { publicApi, unwrap } from '@/lib/api';
import { isoDay, shortDay } from '@/lib/format';

/** Figma 05 · Tìm kiếm khách sạn (destination, dates, guests). */
export function Find() {
  const cities = useQuery({ queryKey: ['cities'], queryFn: () => publicApi.GET('/api/v1/catalog/cities').then(unwrap) });
  const [city, setCity] = useState<string>();
  const [offset, setOffset] = useState(14);
  const [nights, setNights] = useState(2);
  const [guests, setGuests] = useState(2);
  const checkIn = isoDay(offset);
  const checkOut = isoDay(offset + nights);
  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ padding: 16 }}>
      <Card style={{ gap: 4 }}>
        <Text style={styles.section}>Điểm đến</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
          <Chip label="Tất cả" selected={!city} onPress={() => setCity(undefined)} />
          {(cities.data ?? []).map((c) => <Chip key={c.slug} label={c.name!} selected={city === c.slug} onPress={() => setCity(c.slug)} />)}
        </ScrollView>
        <Stepper label="Nhận phòng" value={shortDay(checkIn)} onMinus={() => setOffset((o) => o - 1)} onPlus={() => setOffset((o) => o + 1)} minusDisabled={offset <= 0} />
        <Stepper label="Số đêm" value={`${nights} đêm · trả phòng ${shortDay(checkOut)}`} onMinus={() => setNights((n) => n - 1)} onPlus={() => setNights((n) => n + 1)} minusDisabled={nights <= 1} plusDisabled={nights >= 30} />
        <Stepper label="Khách" value={`${guests} người lớn`} onMinus={() => setGuests((g) => g - 1)} onPlus={() => setGuests((g) => g + 1)} minusDisabled={guests <= 1} plusDisabled={guests >= 6} />
        <Button title="Tìm kiếm" style={{ marginTop: 8 }}
          onPress={() => router.push({ pathname: '/search', params: { ...(city ? { city } : {}), checkIn, checkOut, guests: String(guests) } })} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({ section: { fontSize: 14, fontWeight: '700', color: C.ink } });
