import { useQuery } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Cover } from '@/components/cover';
import { Button, Loading, Message, StatusBadge } from '@/components/ui';
import { C, R } from '@/constants/theme';
import { api, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { shortDay, vnd } from '@/lib/format';

/** Figma 15 · Chuyến đi. */
export function Trips() {
  const { user, ready } = useAuth();
  const q = useQuery({
    queryKey: ['trips', user?.id],
    enabled: !!user,
    queryFn: () => api.GET('/api/v1/bookings', { params: { query: { page: 0, size: 50 } } }).then(unwrap),
  });
  if (!ready) return <Loading />;
  if (!user) {
    return (
      <View style={{ flex: 1, padding: 20, gap: 12, justifyContent: 'center', backgroundColor: C.canvas }}>
        <Message tone="info">Đăng nhập để xem các chuyến đi của bạn.</Message>
        <Button title="Đăng nhập" onPress={() => router.push('/login')} />
      </View>
    );
  }
  if (q.isPending) return <Loading />;
  if (q.isError) return <View style={{ padding: 16 }}><Message>{q.error.message}</Message></View>;
  return (
    <FlatList
      style={{ backgroundColor: C.canvas }}
      data={q.data.items ?? []}
      keyExtractor={(b) => b.code!}
      onRefresh={() => void q.refetch()}
      refreshing={q.isRefetching}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      ListEmptyComponent={<Message tone="info">Bạn chưa có chuyến đi nào.</Message>}
      renderItem={({ item: b }) => (
        <Link href={{ pathname: '/trip/[code]', params: { code: b.code! } }} asChild>
          <Pressable style={styles.card}>
            <Cover scene="hotel-room" style={styles.thumb} />
            <View style={{ flex: 1, padding: 12, gap: 4 }}>
              <Text style={styles.name} numberOfLines={1}>{b.propertyName}</Text>
              <Text style={styles.muted}>{shortDay(b.checkIn)} → {shortDay(b.checkOut)}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <StatusBadge status={b.status} />
                <Text style={styles.price}>{vnd(b.total)}</Text>
              </View>
            </View>
          </Pressable>
        </Link>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  thumb: { width: 96 },
  name: { fontSize: 16, fontWeight: '700', color: C.ink },
  muted: { fontSize: 13, color: C.inkSecondary },
  price: { fontSize: 15, fontWeight: '800', color: C.inkBrand },
});
