import { useQuery } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Cover } from '@/components/cover';
import { Button, Card, Loading, Message } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { publicApi, unwrap } from '@/lib/api';
import { AMENITIES, shortDay, vnd } from '@/lib/format';

/** Figma 08 · Chi tiết khách sạn. */
export function Hotel({ slug, checkIn, checkOut, guests }: { slug: string; checkIn: string; checkOut: string; guests: number }) {
  const q = useQuery({
    queryKey: ['hotel', slug, checkIn, checkOut],
    queryFn: () => publicApi.GET('/api/v1/catalog/properties/{slug}', { params: { path: { slug }, query: { checkIn, checkOut } } }).then(unwrap),
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <View style={{ padding: 16 }}><Message>{q.error.message}</Message></View>;
  const p = q.data;
  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ paddingBottom: 40 }}>
      <Stack.Screen options={{ title: p.name }} />
      <Cover scene={p.coverImage} style={{ height: 220 }} />
      <View style={{ padding: 16, gap: 12 }}>
        <View>
          <Text style={styles.name}>{p.name}</Text>
          <Text style={styles.muted}>{p.address}</Text>
          <View style={[styles.row, { marginTop: 8 }]}>
            <View style={styles.score}><Text style={styles.scoreText}>{p.reviewScore}</Text></View>
            <Text style={styles.muted}>Tuyệt vời · {(p.reviewCount ?? 0).toLocaleString('vi-VN')} đánh giá</Text>
          </View>
        </View>
        <Card>
          <Text style={styles.h}>Giới thiệu</Text>
          <Text style={styles.muted}>{p.description}</Text>
          <View style={[styles.row, { flexWrap: 'wrap', marginTop: 10 }]}>
            {(p.amenities ?? []).map((a) => (
              <Text key={a} style={styles.amenity}>✓ {AMENITIES[a] ?? a}</Text>
            ))}
          </View>
          <Text style={[styles.muted, { marginTop: 10 }]}>
            Nhận phòng từ {p.checkInTime?.slice(0, 5)} · Trả phòng trước {p.checkOutTime?.slice(0, 5)} · Huỷ miễn phí đến {p.freeCancellationHours} giờ trước nhận phòng
          </Text>
        </Card>
        <Text style={styles.h}>Chọn phòng · {shortDay(checkIn)} – {shortDay(checkOut)}</Text>
        {(p.rooms ?? []).map((r) => (
          <Card key={r.id} style={{ gap: 6 }}>
            <Text style={styles.room}>{r.name}</Text>
            <Text style={styles.muted}>{r.sizeM2} m² · {r.bedType} · tối đa {r.maxOccupancy} khách</Text>
            {r.breakfastIncluded ? <Text style={{ color: C.inkSuccess }}>✓ Bao gồm bữa sáng</Text> : null}
            <View style={[styles.row, { justifyContent: 'space-between', marginTop: 6 }]}>
              <View>
                <Text style={styles.price}>{vnd(r.nightlyPrice ?? r.basePrice)}<Text style={styles.muted}> /đêm</Text></Text>
                <Text style={[styles.muted, r.available && (r.availableRooms ?? 9) <= 3 ? { color: C.inkAccent, fontWeight: '700' } : null]}>
                  {r.available ? `Còn ${r.availableRooms} phòng · tổng ${vnd(r.totalPrice)}` : 'Hết phòng'}
                </Text>
              </View>
              {r.available ? (
                <Button
                  title="Đặt"
                  onPress={() => router.push({ pathname: '/checkout', params: { slug, roomTypeId: r.id!, checkIn, checkOut, guests: String(guests) } })}
                  style={{ paddingVertical: 10 }}
                />
              ) : null}
            </View>
          </Card>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  name: { fontSize: 24, fontWeight: '800', color: C.ink },
  muted: { fontSize: 14, color: C.inkSecondary, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  score: { backgroundColor: C.brand, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  scoreText: { color: '#fff', fontWeight: '800' },
  h: { fontSize: 17, fontWeight: '700', color: C.ink, marginBottom: 4 },
  amenity: { fontSize: 13, color: C.inkBrand, backgroundColor: C.brandSubtle, paddingHorizontal: 10, paddingVertical: 4, borderRadius: R.full, overflow: 'hidden' },
  room: { fontSize: 17, fontWeight: '700', color: C.ink },
  price: { fontSize: 20, fontWeight: '800', color: C.inkBrand },
});
