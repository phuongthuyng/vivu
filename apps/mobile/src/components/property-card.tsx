import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PropertyCard as Card } from '@vivu/api-client';
import { C, R } from '@/constants/theme';
import { vnd } from '@/lib/format';
import { Cover } from './cover';
import { HeartButton } from './heart-button';
import { Icon } from './icon';

export function PropertyCard({ p, checkIn, checkOut, guests }: { p: Card; checkIn: string; checkOut: string; guests: number }) {
  return (
    <Link href={{ pathname: '/hotel/[slug]', params: { slug: p.slug!, checkIn, checkOut, guests: String(guests) } }} asChild>
      <Pressable style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
        <View style={styles.cover}>
          <Cover scene={p.coverImage} />
          <View style={styles.heart}><HeartButton propertyId={p.id!} /></View>
        </View>
        <View style={styles.body}>
          <View style={styles.row}>
            <Text style={styles.type}>{p.propertyType === 'RESORT' ? 'Resort' : p.propertyType === 'HOMESTAY' ? 'Homestay' : 'Khách sạn'}</Text>
            {p.starRating ? <Text style={{ color: C.rating }}>{'★'.repeat(p.starRating)}</Text> : null}
          </View>
          <Text style={styles.name} numberOfLines={2}>{p.name}</Text>
          <View style={styles.row}><Icon name="pin" size={14} color={C.inkSecondary} /><Text style={styles.address} numberOfLines={1}>{p.address}</Text></View>
          <View style={[styles.row, { justifyContent: 'space-between', marginTop: 8 }]}>
            <View style={styles.row}>
              <View style={styles.score}><Text style={styles.scoreText}>{p.reviewScore ?? '–'}</Text></View>
              <Text style={styles.reviews}>{(p.reviewCount ?? 0).toLocaleString('vi-VN')} đánh giá</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.price}>{vnd(p.nightlyPriceFrom)}</Text>
              <Text style={styles.perNight}>/đêm</Text>
            </View>
          </View>
          {p.freeCancellation ? <Text style={styles.free}>✓ Huỷ miễn phí</Text> : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  cover: { height: 160 },
  heart: { position: 'absolute', top: 10, right: 10 },
  body: { padding: 14, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  type: { fontSize: 12, fontWeight: '700', color: C.inkBrand, backgroundColor: C.brandSubtle, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  name: { fontSize: 17, fontWeight: '700', color: C.ink },
  address: { fontSize: 13, color: C.inkSecondary },
  score: { backgroundColor: C.brand, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 },
  scoreText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  reviews: { fontSize: 12, color: C.inkSecondary },
  price: { fontSize: 19, fontWeight: '800', color: C.inkBrand },
  perNight: { fontSize: 11, color: C.inkTertiary },
  free: { fontSize: 13, color: C.inkSuccess, fontWeight: '600', marginTop: 4 },
});
