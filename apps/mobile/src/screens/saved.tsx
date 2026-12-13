import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cover } from '@/components/cover';
import { HeartButton } from '@/components/heart-button';
import { Icon } from '@/components/icon';
import { Button, Loading, Message } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { api, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { isoDay, vnd } from '@/lib/format';

/** Figma 33 · Đã lưu. */
export function Saved() {
  const insets = useSafeAreaInsets();
  const { user, ready } = useAuth();
  const q = useQuery({ queryKey: ['favorites', 'list', user?.id], enabled: !!user, queryFn: () => api.GET('/api/v1/favorites').then(unwrap) });
  const header = <Text style={[styles.title, { paddingTop: insets.top + 12 }]}>Đã lưu</Text>;
  if (!ready) return <Loading />;
  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: C.canvas, padding: 16 }}>
        {header}
        <Message tone="info">Đăng nhập để lưu khách sạn yêu thích và xem lại trên mọi thiết bị.</Message>
        <Button title="Đăng nhập" style={{ marginTop: 12 }} onPress={() => router.push('/login')} />
      </View>
    );
  }
  return (
    <FlatList
      style={{ backgroundColor: C.canvas }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
      ListHeaderComponent={header}
      data={q.data ?? []}
      keyExtractor={(p) => p.id!}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
      ListEmptyComponent={q.isPending ? <Loading /> : <Message tone="info">Chưa có chỗ ở nào được lưu. Bấm ♥ trên khách sạn để lưu.</Message>}
      renderItem={({ item: p }) => (
        <Pressable style={styles.card} onPress={() => router.push({ pathname: '/hotel/[slug]', params: { slug: p.slug!, checkIn: isoDay(14), checkOut: isoDay(16), guests: '2' } })}>
          <View style={styles.thumb}><Cover scene={p.coverImage} /></View>
          <View style={{ flex: 1, padding: 12, gap: 3 }}>
            <Text style={styles.name} numberOfLines={2}>{p.name}</Text>
            <View style={styles.row}><Icon name="pin" size={14} color={C.inkSecondary} /><Text style={styles.muted}>{p.city}</Text></View>
            <View style={styles.row}><Icon name="star" size={14} color={C.rating} /><Text style={styles.muted}>{p.reviewScore} · {(p.reviewCount ?? 0).toLocaleString('vi-VN')} đánh giá</Text></View>
            <Text style={styles.price}>từ {vnd(p.priceFrom)}<Text style={styles.muted}> /đêm</Text></Text>
          </View>
          <View style={{ padding: 10 }}><HeartButton propertyId={p.id!} size={34} /></View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: C.ink, marginBottom: 12 },
  card: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  thumb: { width: 110 },
  name: { fontSize: 16, fontWeight: '700', color: C.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  muted: { fontSize: 13, color: C.inkSecondary },
  price: { fontSize: 16, fontWeight: '800', color: C.inkBrand, marginTop: 2 },
});
