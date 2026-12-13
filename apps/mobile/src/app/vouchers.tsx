import { Stack } from 'expo-router';
import { Vouchers } from '@/screens/vouchers';

export default function VouchersRoute() {
  return (
    <>
      <Stack.Screen options={{ title: 'Ví voucher' }} />
      <Vouchers />
    </>
  );
}
