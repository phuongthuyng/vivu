import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Loading, Message, StatusBadge } from '@/components/ui';
import { C } from '@/constants/theme';
import { api, unwrap } from '@/lib/api';
import { confirm } from '@/lib/confirm';
import { shortDay, vnd } from '@/lib/format';

const dateTime = (iso?: string) =>
  iso ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(iso)) : '–';

/** Figma 44 · Chi tiết đặt chỗ, 45 · Huỷ & hoàn tiền. */
export function Trip({ code }: { code: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['booking', code], queryFn: () => api.GET('/api/v1/bookings/{code}', { params: { path: { code } } }).then(unwrap) });
  const cancel = useMutation({
    mutationFn: () => api.POST('/api/v1/bookings/{code}/cancel', { params: { path: { code } }, body: { reason: 'Khách huỷ trên app' } }).then(unwrap),
    onSuccess: (b) => {
      qc.setQueryData(['booking', code], b);
      void qc.invalidateQueries({ queryKey: ['trips'] });
    },
  });
  if (q.isPending) return <Loading />;
  if (q.isError) return <View style={{ padding: 16 }}><Message>{q.error.message}</Message></View>;
  const b = q.data;
  const free = b.freeCancellationUntil && new Date(b.freeCancellationUntil) > new Date();

  async function onCancel() {
    const ok = await confirm(`Huỷ đơn ${b.code}?`, b.status === 'CONFIRMED' ? (free ? 'Bạn được hoàn 100%.' : 'Bạn được hoàn 50%.') : 'Phòng sẽ được nhả ra.');
    if (ok) cancel.mutate();
  }

  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      {b.status === 'CANCELLED' && b.refundAmount ? (
        <Message tone="success">Đã huỷ. Số tiền hoàn {vnd(b.refundAmount)} về tài khoản trong 3–5 ngày làm việc.</Message>
      ) : null}
      <Card style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.code}>{b.code}</Text>
          <StatusBadge status={b.status} />
        </View>
        <Text style={styles.h}>{b.propertyName}</Text>
        <Text style={styles.muted}>{b.rooms} × {b.roomTypeName} · {b.guests} khách</Text>
        <Text style={styles.muted}>Nhận {shortDay(b.checkIn)} · Trả {shortDay(b.checkOut)}</Text>
        <Text style={styles.muted}>Người nhận phòng: {b.guestName} · {b.guestPhone}</Text>
      </Card>
      <Card style={{ gap: 4 }}>
        <Row label="Giá phòng" value={vnd(b.subtotal)} />
        <Row label="Thuế & phí" value={vnd(b.taxes)} />
        <Row label="Tổng" value={vnd(b.total)} strong />
        {b.refundAmount != null ? <Row label="Đã hoàn" value={vnd(b.refundAmount)} /> : null}
      </Card>
      <Message tone="success">
        {free ? `Huỷ miễn phí trước ${dateTime(b.freeCancellationUntil)}. ` : 'Đã quá hạn huỷ miễn phí. '}Sau đó hoàn 50%; không huỷ online từ ngày nhận phòng.
      </Message>
      {cancel.isError ? <Message>{cancel.error.message}</Message> : null}
      {b.status === 'PENDING_PAYMENT' || b.status === 'CONFIRMED' ? (
        <Button title="Huỷ đặt chỗ" variant="danger" onPress={onCancel} loading={cancel.isPending} />
      ) : null}
    </ScrollView>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={strong ? styles.strong : styles.muted}>{label}</Text>
      <Text style={strong ? [styles.strong, { color: C.inkBrand }] : styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  code: { fontSize: 18, fontWeight: '800', color: C.inkBrand },
  h: { fontSize: 18, fontWeight: '700', color: C.ink },
  muted: { fontSize: 14, color: C.inkSecondary },
  value: { fontSize: 14, color: C.ink, fontWeight: '600' },
  strong: { fontSize: 17, fontWeight: '800', color: C.ink },
});
