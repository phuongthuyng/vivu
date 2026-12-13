import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@vivu/design-tokens/icons';
import { Cover } from '@/components/cover';
import { HeartButton } from '@/components/heart-button';
import { Icon } from '@/components/icon';
import { Button, Loading, Message } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { publicApi, unwrap } from '@/lib/api';
import { AMENITIES, shortDay, vnd } from '@/lib/format';

const AMENITY_ICONS: Record<string, IconName> = { WIFI: 'wifi', POOL: 'pool', BREAKFAST: 'coffee', AIRPORT_SHUTTLE: 'bus', SPA: 'sun', AIR_CONDITIONING: 'sun' };

/** Figma 08 · Chi tiết khách sạn. */
export function Hotel({ slug, checkIn, checkOut, guests }: { slug: string; checkIn: string; checkOut: string; guests: number }) {
  const insets = useSafeAreaInsets();
  const q = useQuery({
    queryKey: ['hotel', slug, checkIn, checkOut],
    queryFn: () => publicApi.GET('/api/v1/catalog/properties/{slug}', { params: { path: { slug }, query: { checkIn, checkOut } } }).then(unwrap),
  });
  const [roomId, setRoomId] = useState<string>();
  if (q.isPending) return <Loading />;
  if (q.isError) return <View style={{ padding: 16, paddingTop: insets.top + 16 }}><Message>{q.error.message}</Message></View>;
  const p = q.data;
  const rooms = p.rooms ?? [];
  const selected = rooms.find((r) => r.id === roomId) ?? rooms.find((r) => r.available);
  const nights = Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000);

  return (
    <View style={{ flex: 1, backgroundColor: C.canvas }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.gallery}>
          <Cover scene={p.coverImage} />
          <View style={[styles.topBar, { top: insets.top + 8 }]}>
            <Pressable style={styles.round} onPress={() => router.back()} accessibilityLabel="Quay lại"><Icon name="chevron-left" /></Pressable>
            <HeartButton propertyId={p.id!} size={40} />
          </View>
          <View style={styles.count}><Text style={styles.countText}>1/24 ảnh</Text></View>
        </View>
        <View style={styles.sheet}>
          <View style={styles.row}>
            <Text style={styles.tag}>Vivu Ưu đãi</Text>
            <Text style={[styles.tag, { backgroundColor: C.surfaceAlt, color: C.ink }]}>
              {p.propertyType === 'RESORT' ? 'Resort' : p.propertyType === 'HOMESTAY' ? 'Homestay' : 'Khách sạn'} {p.starRating} sao
            </Text>
          </View>
          <Text style={styles.name}>{p.name}</Text>
          <View style={styles.row}><Icon name="pin" size={18} color={C.inkBrand} /><Text style={styles.muted}>{p.address}</Text></View>
          <View style={styles.score}>
            <View style={styles.scoreBadge}><Text style={styles.scoreNum}>{p.reviewScore}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.scoreLabel}>Tuyệt vời</Text>
              <Text style={styles.muted}>Từ {(p.reviewCount ?? 0).toLocaleString('vi-VN')} đánh giá đã xác thực</Text>
            </View>
            <Icon name="chevron-right" color={C.inkBrand} />
          </View>

          <Text style={styles.h}>Tiện ích nổi bật</Text>
          <View style={styles.amenities}>
            {(p.amenities ?? []).slice(0, 4).map((a) => (
              <View key={a} style={styles.amenity}>
                <Icon name={AMENITY_ICONS[a] ?? 'check'} size={22} />
                <Text style={styles.amenityText} numberOfLines={2}>{AMENITIES[a] ?? a}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.h}>Giới thiệu</Text>
          <Text style={styles.muted}>{p.description}</Text>

          <Text style={styles.h}>Chọn phòng · {shortDay(checkIn)} – {shortDay(checkOut)}</Text>
          {rooms.map((r) => {
            const on = selected?.id === r.id;
            return (
              <Pressable key={r.id} disabled={!r.available} onPress={() => setRoomId(r.id)} style={[styles.room, on && styles.roomOn, !r.available && { opacity: 0.5 }]}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.roomName}>{r.name}</Text>
                  <Text style={styles.muted}>{r.sizeM2} m² · {r.bedType} · tối đa {r.maxOccupancy} khách</Text>
                  {r.breakfastIncluded ? <Text style={{ color: C.inkSuccess, fontSize: 13 }}>✓ Bao gồm bữa sáng</Text> : null}
                  <Text style={[styles.muted, r.available && (r.availableRooms ?? 9) <= 3 ? { color: C.inkAccent, fontWeight: '700' } : null]}>
                    {r.available ? `Còn ${r.availableRooms} phòng` : 'Hết phòng'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.price}>{vnd(r.nightlyPrice ?? r.basePrice)}</Text>
                  <Text style={styles.muted}>/đêm</Text>
                </View>
              </Pressable>
            );
          })}
          <Text style={[styles.muted, { marginTop: 8 }]}>
            Nhận phòng từ {p.checkInTime?.slice(0, 5)} · Trả phòng trước {p.checkOutTime?.slice(0, 5)} · Huỷ miễn phí đến {p.freeCancellationHours} giờ trước nhận phòng
          </Text>
        </View>
      </ScrollView>
      {selected ? (
        <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.muted}>Tổng {nights} đêm, chưa gồm thuế</Text>
            <Text style={styles.total}>{vnd(selected.totalPrice)}</Text>
          </View>
          <Button title="Đặt phòng" onPress={() => router.push({ pathname: '/checkout', params: { slug, roomTypeId: selected.id!, checkIn, checkOut, guests: String(guests) } })} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gallery: { height: 300 },
  topBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  count: { position: 'absolute', right: 16, bottom: 40, backgroundColor: 'rgba(18,20,23,0.65)', borderRadius: R.full, paddingHorizontal: 10, paddingVertical: 4 },
  countText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  sheet: { marginTop: -24, backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tag: { fontSize: 12, fontWeight: '700', color: C.inkBrand, backgroundColor: C.brandSubtle, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: 'hidden' },
  name: { fontSize: 26, fontWeight: '800', color: C.ink, lineHeight: 32 },
  muted: { fontSize: 14, color: C.inkSecondary, lineHeight: 20, flexShrink: 1 },
  score: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.brandSubtle, borderRadius: R.lg, padding: 12 },
  scoreBadge: { backgroundColor: C.brand, borderRadius: 10, width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  scoreNum: { color: '#fff', fontSize: 20, fontWeight: '800' },
  scoreLabel: { fontSize: 17, fontWeight: '800', color: C.inkBrand },
  h: { fontSize: 18, fontWeight: '800', color: C.ink, marginTop: 10 },
  amenities: { flexDirection: 'row', gap: 10 },
  amenity: { flex: 1, backgroundColor: C.surfaceAlt, borderRadius: R.md, paddingVertical: 12, alignItems: 'center', gap: 6 },
  amenityText: { fontSize: 12, fontWeight: '600', color: C.ink, textAlign: 'center' },
  room: { flexDirection: 'row', gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: R.lg, padding: 14 },
  roomOn: { borderColor: C.brand, backgroundColor: C.brandSubtle },
  roomName: { fontSize: 16, fontWeight: '700', color: C.ink },
  price: { fontSize: 18, fontWeight: '800', color: C.inkBrand },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 16, paddingTop: 12 },
  total: { fontSize: 22, fontWeight: '800', color: C.inkAccent },
});
