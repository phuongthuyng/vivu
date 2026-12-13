import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@vivu/design-tokens/icons';
import { Cover } from '@/components/cover';
import { Icon } from '@/components/icon';
import { PropertyCard } from '@/components/property-card';
import { C, R } from '@/constants/theme';
import { publicApi, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { isoDay } from '@/lib/format';

const CATEGORIES: { icon: IconName; label: string; bg: string; fg: string; go: () => void }[] = [
  { icon: 'bed', label: 'Khách sạn', bg: '#E6F5F4', fg: '#00807A', go: () => router.push('/find') },
  { icon: 'plane', label: 'Vé máy bay', bg: '#EAF2FE', fg: '#1E4FD8', go: () => router.push({ pathname: '/tickets/[kind]', params: { kind: 'flights' } }) },
  { icon: 'bus', label: 'Xe khách', bg: '#E8F6EF', fg: '#12805C', go: () => router.push({ pathname: '/tickets/[kind]', params: { kind: 'bus' } }) },
  { icon: 'train', label: 'Tàu hoả', bg: '#FFF4EC', fg: '#E8620A', go: () => router.push({ pathname: '/tickets/[kind]', params: { kind: 'train' } }) },
  { icon: 'compass', label: 'Tour', bg: '#FDECEC', fg: '#D64545', go: () => router.push('/explore') },
  { icon: 'ticket', label: 'Vui chơi', bg: '#E6F5F4', fg: '#00807A', go: () => router.push('/explore') },
  { icon: 'home', label: 'Homestay', bg: '#FFF4EC', fg: '#E8620A', go: () => router.push({ pathname: '/search', params: { checkIn: isoDay(14), checkOut: isoDay(16), guests: '2', types: 'HOMESTAY' } }) },
  { icon: 'gift', label: 'Ưu đãi', bg: '#FDECEC', fg: '#D64545', go: () => router.push('/vouchers') },
];

/** Figma 04 · Trang chủ. */
export function Home() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const cities = useQuery({ queryKey: ['cities'], queryFn: () => publicApi.GET('/api/v1/catalog/cities').then(unwrap) });
  const vouchers = useQuery({ queryKey: ['vouchers'], queryFn: () => publicApi.GET('/api/v1/vouchers').then(unwrap) });
  const checkIn = isoDay(14);
  const checkOut = isoDay(16);
  const hotels = useQuery({
    queryKey: ['home-hotels', checkIn],
    queryFn: () => publicApi.GET('/api/v1/catalog/properties', { params: { query: { checkIn, checkOut, guests: 2, sort: 'RATING', size: 4 } } }).then(unwrap),
  });
  const promo = vouchers.data?.[0];
  const firstName = user?.fullName?.split(' ').slice(-1)[0];
  const initials = (user?.fullName ?? 'Vivu').split(' ').filter(Boolean).slice(-2).map((w) => w[0]).join('').toUpperCase();

  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ paddingBottom: 32 }}>
      <LinearGradient colors={[C.brand, C.brandStrong]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 16 }]}>
        <View style={styles.heroRow}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello}>Xin chào{firstName ? `, ${firstName}` : ''} 👋</Text>
            <Text style={styles.title}>Hôm nay bạn muốn đi đâu?</Text>
          </View>
          <Pressable style={styles.bell} accessibilityLabel="Thông báo">
            <Icon name="bell" color="#fff" />
            <View style={styles.dot} />
          </Pressable>
        </View>
        <Pressable style={styles.searchBar} onPress={() => router.push('/find')} accessibilityRole="search">
          <Icon name="search" color={C.inkBrand} />
          <Text style={styles.searchText}>Bạn muốn đi đâu?</Text>
          <View style={styles.filterBtn}><Icon name="filter" size={18} color="#fff" /></View>
        </Pressable>
      </LinearGradient>

      <View style={styles.categories}>
        {CATEGORIES.map((c) => (
          <Pressable key={c.label} style={styles.category} onPress={c.go}>
            <View style={[styles.catIcon, { backgroundColor: c.bg }]}><Icon name={c.icon} size={26} color={c.fg} /></View>
            <Text style={styles.catLabel}>{c.label}</Text>
          </Pressable>
        ))}
      </View>

      {promo ? (
        <Pressable onPress={() => router.push('/vouchers')}>
          <LinearGradient colors={[C.brand, C.brandStrong]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.promo}>
            <View style={styles.promoSun} />
            <Text style={styles.promoKicker}>FLASH SALE CUỐI TUẦN</Text>
            <Text style={styles.promoTitle}>{promo.title}</Text>
            <View style={styles.promoCode}><Text style={styles.promoCodeText}>Mã: {promo.code}</Text></View>
          </LinearGradient>
        </Pressable>
      ) : null}

      <Header title="Điểm đến nổi bật" onMore={() => router.push('/explore')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
        {(cities.data ?? []).map((c) => (
          <Pressable key={c.slug} style={styles.dest}
            onPress={() => router.push({ pathname: '/search', params: { city: c.slug!, checkIn, checkOut, guests: '2' } })}>
            <Cover scene={c.slug} />
            <View style={styles.destLabel}>
              <Text style={styles.destName}>{c.name}</Text>
              <Text style={styles.destRegion}>{c.region}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>

      <Header title="Khách sạn giá tốt 🔥" onMore={() => router.push({ pathname: '/search', params: { checkIn, checkOut, guests: '2' } })} />
      <View style={{ paddingHorizontal: 16, gap: 14 }}>
        {(hotels.data?.items ?? []).map((p) => <PropertyCard key={p.id} p={p} checkIn={checkIn} checkOut={checkOut} guests={2} />)}
      </View>
    </ScrollView>
  );
}

function Header({ title, onMore }: { title: string; onMore: () => void }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Pressable onPress={onMore}><Text style={styles.more}>Xem tất cả</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: 16, paddingBottom: 28, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, gap: 18 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800' },
  hello: { color: 'rgba(255,255,255,0.88)', fontSize: 14 },
  title: { color: '#fff', fontSize: 19, fontWeight: '800', marginTop: 2 },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent, borderWidth: 1.5, borderColor: '#fff' },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: R.full, paddingLeft: 18, paddingRight: 6, height: 54 },
  searchText: { flex: 1, color: C.inkTertiary, fontSize: 16 },
  filterBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.brand, alignItems: 'center', justifyContent: 'center' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#fff', margin: 16, borderRadius: R.lg, paddingVertical: 14, borderWidth: 1, borderColor: C.line },
  category: { width: '25%', alignItems: 'center', gap: 6, paddingVertical: 8 },
  catIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  catLabel: { fontSize: 12, fontWeight: '600', color: C.ink },
  promo: { marginHorizontal: 16, borderRadius: R.lg, padding: 18, overflow: 'hidden', minHeight: 130 },
  promoSun: { position: 'absolute', right: -24, top: -20, width: 120, height: 120, borderRadius: 60, backgroundColor: '#F5C542' },
  promoKicker: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  promoTitle: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 4, maxWidth: '70%' },
  promoCode: { backgroundColor: C.accent, alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, marginTop: 10 },
  promoCodeText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, marginTop: 24, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.ink },
  more: { color: C.inkBrand, fontWeight: '700' },
  dest: { width: 150, height: 190, borderRadius: R.lg, overflow: 'hidden', justifyContent: 'flex-end' },
  destLabel: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, backgroundColor: 'rgba(0,0,0,0.22)' },
  destName: { color: '#fff', fontSize: 16, fontWeight: '800' },
  destRegion: { color: 'rgba(255,255,255,0.9)', fontSize: 11 },
});
