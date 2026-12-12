import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Loading, Message, StatusBadge } from '@/components/ui';
import { C } from '@/constants/theme';
import { api, unwrap } from '@/lib/api';
import { shortDay, vnd } from '@/lib/format';

/** Figma 10 · Đặt phòng thành công. Polls while the payment event confirms the booking asynchronously. */
export function BookingResult({ code, status }: { code: string; status?: string }) {
  const paid = status === 'success';
  const q = useQuery({
    queryKey: ['booking', code],
    queryFn: () => api.GET('/api/v1/bookings/{code}', { params: { path: { code } } }).then(unwrap),
    refetchInterval: (query) => (paid && query.state.data?.status === 'PENDING_PAYMENT' ? 1500 : false),
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <View style={{ padding: 16 }}><Message>{q.error.message}</Message></View>;
  const b = q.data;
  const confirmed = b.status === 'CONFIRMED';
  const waiting = paid && b.status === 'PENDING_PAYMENT';
  return (
    <View style={{ flex: 1, backgroundColor: C.canvas, padding: 20, gap: 16, justifyContent: 'center' }}>
      <View style={[styles.icon, { backgroundColor: confirmed ? C.brand : waiting ? C.accent : C.inkTertiary }]}>
        <Text style={styles.iconText}>{confirmed ? '✓' : waiting ? '…' : '!'}</Text>
      </View>
      <Text style={styles.title}>{confirmed ? 'Đặt phòng thành công!' : waiting ? 'Đang xác nhận…' : 'Thanh toán chưa hoàn tất'}</Text>
      <Text style={styles.sub}>
        {confirmed ? `Email xác nhận đã gửi tới ${b.guestEmail}` : waiting ? 'Vivu đang xác nhận với khách sạn' : 'Phòng vẫn được giữ đến hết thời gian giữ chỗ'}
      </Text>
      <Card style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.code}>{b.code}</Text>
          <StatusBadge status={b.status} />
        </View>
        <Text style={styles.h}>{b.propertyName}</Text>
        <Text style={styles.sub2}>{b.roomTypeName} · {shortDay(b.checkIn)} → {shortDay(b.checkOut)}</Text>
        <Text style={styles.h}>Tổng {vnd(b.total)}</Text>
      </Card>
      <Button title="Xem chi tiết đơn" variant="secondary" onPress={() => router.replace({ pathname: '/trip/[code]', params: { code: b.code! } })} />
      <Button title="Về trang chủ" onPress={() => router.replace('/')} />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 72, height: 72, borderRadius: 36, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  iconText: { color: '#fff', fontSize: 34, fontWeight: '800' },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center', color: C.ink },
  sub: { fontSize: 14, textAlign: 'center', color: C.inkSecondary },
  sub2: { fontSize: 14, color: C.inkSecondary },
  code: { fontSize: 18, fontWeight: '800', color: C.inkBrand, fontFamily: 'monospace' },
  h: { fontSize: 16, fontWeight: '700', color: C.ink },
});
