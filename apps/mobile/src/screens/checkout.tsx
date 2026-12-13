import { useQuery } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Field, Loading, Message } from '@/components/ui';
import { C } from '@/constants/theme';
import type { Schemas } from '@vivu/api-client';
import { api, publicApi, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { shortDay, vnd } from '@/lib/format';

type Props = { slug: string; roomTypeId: string; checkIn: string; checkOut: string; guests: number };

/**
 * Figma 09 · Thanh toán. Creates the booking (rooms held 15 minutes, idempotent), then opens the payment provider in
 * an in-app browser session that returns to the app through the vivu:// deep link.
 */
export function Checkout({ slug, roomTypeId, checkIn, checkOut, guests }: Props) {
  const { user, ready } = useAuth();
  const hotel = useQuery({
    queryKey: ['hotel', slug, checkIn, checkOut],
    queryFn: () => publicApi.GET('/api/v1/catalog/properties/{slug}', { params: { path: { slug }, query: { checkIn, checkOut } } }).then(unwrap),
  });

  if (!ready || hotel.isPending) return <Loading />;
  if (hotel.isError) return <View style={{ padding: 16 }}><Message>{hotel.error.message}</Message></View>;
  if (!user) {
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Message tone="info">Đăng nhập để giữ phòng và thanh toán.</Message>
        <Button title="Đăng nhập" onPress={() => router.push('/login')} />
      </View>
    );
  }

  return <CheckoutForm hotel={hotel.data} user={user} {...{ slug, roomTypeId, checkIn, checkOut, guests }} />;
}

/** Mounted only once the user is known, so the guest fields start pre-filled from the profile. */
function CheckoutForm({ hotel, user, roomTypeId, checkIn, checkOut, guests }: Props & {
  hotel: Schemas['PropertyDetail'];
  user: Schemas['UserResponse'];
}) {
  // One key per checkout screen: a retried tap after a network error returns the same booking instead of a second one.
  const idempotencyKey = useRef<string | null>(null);
  const [fullName, setFullName] = useState(user.fullName ?? '');
  const [email, setEmail] = useState(user.email ?? '');
  const [phone, setPhone] = useState(user.phone ?? '');
  const [error, setError] = useState<string>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [voucherInput, setVoucherInput] = useState('');
  const [voucher, setVoucher] = useState<{ code: string; title: string; discount: number }>();
  const [voucherError, setVoucherError] = useState<string>();
  const room = (hotel.rooms ?? []).find((r) => r.id === roomTypeId);
  const subtotal = room?.totalPrice ?? 0;
  const discount = voucher?.discount ?? 0;
  const taxes = Math.round((subtotal - discount) * 0.1);
  const total = subtotal - discount + taxes;

  async function applyVoucher() {
    setVoucherError(undefined);
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;
    const r = await api.GET('/api/v1/vouchers/quote', { params: { query: { code, product: 'HOTEL', amount: subtotal } } });
    if (r.data) setVoucher({ code: r.data.code!, title: r.data.title!, discount: r.data.discount ?? 0 });
    else {
      setVoucher(undefined);
      setVoucherError((r as { error?: { detail?: string } }).error?.detail ?? 'Mã không hợp lệ');
    }
  }

  async function pay() {
    setBusy(true);
    setError(undefined);
    setFieldErrors({});
    idempotencyKey.current ??= `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    try {
      const created = await api.POST('/api/v1/bookings', {
        params: { header: { 'Idempotency-Key': idempotencyKey.current } },
        body: { roomTypeId, checkIn, checkOut, rooms: 1, guests, guest: { fullName, email, phone }, ...(voucher ? { voucherCode: voucher.code } : {}) },
      });
      if (!created.data) {
        const p = created.error as { detail?: string; errors?: Record<string, string> } | undefined;
        setError(p?.detail ?? 'Không tạo được đơn');
        setFieldErrors(p?.errors ?? {});
        return;
      }
      const code = created.data.code!;
      const returnUrl = Linking.createURL('booking/result', { queryParams: { code } });
      const session = await api
        .POST('/api/v1/bookings/{code}/payments', { params: { path: { code } }, body: { method: 'SANDBOX', returnUrl } })
        .then(unwrap);
      const result = await WebBrowser.openAuthSessionAsync(session.redirectUrl!, returnUrl);
      const status = result.type === 'success' ? (Linking.parse(result.url).queryParams?.status as string | undefined) : 'cancelled';
      router.replace({ pathname: '/booking/result', params: { code, status: status ?? 'unknown' } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Đã có lỗi xảy ra');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      <Card style={{ gap: 4 }}>
        <Text style={styles.h}>{hotel.name}</Text>
        <Text style={styles.muted}>{room?.name} · {guests} khách</Text>
        <Text style={styles.muted}>{shortDay(checkIn)} → {shortDay(checkOut)}</Text>
        <View style={styles.line} />
        <Row label="Giá phòng" value={vnd(subtotal)} />
        {discount > 0 ? <Row label={`Mã ${voucher?.code}`} value={`−${vnd(discount)}`} /> : null}
        <Row label="Thuế & phí (10%)" value={vnd(taxes)} />
        <Row label="Tổng cộng" value={vnd(total)} strong />
      </Card>
      <Card style={{ gap: 8 }}>
        <Text style={styles.h}>Mã giảm giá</Text>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Field label="Nhập mã (VD: VIVU50)" value={voucherInput} onChangeText={setVoucherInput} autoCapitalize="characters" />
          </View>
          <Button title="Áp dụng" variant="secondary" onPress={applyVoucher} style={{ paddingVertical: 12 }} />
        </View>
        {voucherError ? <Text style={{ color: C.inkDanger, fontSize: 13 }}>{voucherError}</Text> : null}
        {voucher ? <Text style={{ color: C.inkSuccess, fontSize: 13 }}>✓ {voucher.title}</Text> : null}
      </Card>
      <Card style={{ gap: 12 }}>
        <Text style={styles.h}>Thông tin người nhận phòng</Text>
        <Field label="Họ và tên" value={fullName} onChangeText={setFullName} error={fieldErrors['guest.fullName']} autoComplete="name" />
        <Field label="Số điện thoại" value={phone} onChangeText={setPhone} error={fieldErrors['guest.phone']} keyboardType="phone-pad" placeholder="0912345678" />
        <Field label="Email nhận xác nhận" value={email} onChangeText={setEmail} error={fieldErrors['guest.email']} keyboardType="email-address" autoCapitalize="none" />
      </Card>
      <Message tone="info">Thanh toán qua Vivu Pay (sandbox): phòng được giữ 15 phút, không trừ tiền thật.</Message>
      {error ? <Message>{error}</Message> : null}
      <Button title={`Thanh toán ${vnd(total)}`} variant="accent" onPress={pay} loading={busy} disabled={!room?.available} />
    </ScrollView>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
      <Text style={strong ? styles.strong : styles.muted}>{label}</Text>
      <Text style={strong ? [styles.strong, { color: C.inkBrand }] : styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  h: { fontSize: 17, fontWeight: '700', color: C.ink },
  muted: { fontSize: 14, color: C.inkSecondary },
  value: { fontSize: 14, color: C.ink, fontWeight: '600' },
  strong: { fontSize: 17, fontWeight: '800', color: C.ink },
  line: { height: 1, backgroundColor: C.line, marginVertical: 8 },
});
