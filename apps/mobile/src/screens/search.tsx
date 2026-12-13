import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { FlatList, ScrollView, Text, View } from 'react-native';
import { PropertyCard } from '@/components/property-card';
import { Chip, Loading, Message } from '@/components/ui';
import { C } from '@/constants/theme';
import { publicApi, unwrap } from '@/lib/api';
import { shortDay } from '@/lib/format';

const SORTS = [
  ['RECOMMENDED', 'Phù hợp'],
  ['PRICE_ASC', 'Giá thấp'],
  ['RATING', 'Đánh giá cao'],
] as const;

/** Figma 06 · Kết quả tìm kiếm. */
export function Search({ city, checkIn, checkOut, guests, types }: { city?: string; checkIn: string; checkOut: string; guests: number; types?: string }) {
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>('RECOMMENDED');
  const q = useQuery({
    queryKey: ['search', city, checkIn, checkOut, guests, sort, types],
    queryFn: () =>
      publicApi.GET('/api/v1/catalog/properties', { params: { query: { city, checkIn, checkOut, guests, sort, ...(types ? { types: [types] } : {}) } } }).then(unwrap),
  });
  const items = q.data?.items ?? [];
  return (
    <View style={{ flex: 1, backgroundColor: C.canvas }}>
      <Stack.Screen options={{ title: `${shortDay(checkIn)} – ${shortDay(checkOut)} · ${guests} khách` }} />
      <View>
        <ScrollView horizontal contentContainerStyle={{ gap: 8, padding: 16 }} showsHorizontalScrollIndicator={false}>
          {SORTS.map(([v, l]) => (
            <Chip key={v} label={l} selected={sort === v} onPress={() => setSort(v)} />
          ))}
        </ScrollView>
      </View>
      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <View style={{ padding: 16 }}><Message>{q.error.message}</Message></View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(p) => p.id!}
          contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 14 }}
          ListHeaderComponent={<Text style={{ color: C.inkSecondary }}>{q.data?.total ?? 0} chỗ ở còn phòng</Text>}
          ListEmptyComponent={<Message tone="info">Không còn phòng phù hợp. Thử đổi ngày hoặc điểm đến nhé.</Message>}
          renderItem={({ item }) => <PropertyCard p={item} checkIn={checkIn} checkOut={checkOut} guests={guests} />}
        />
      )}
    </View>
  );
}
