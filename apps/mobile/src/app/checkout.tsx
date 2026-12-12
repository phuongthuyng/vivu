import { useLocalSearchParams } from 'expo-router';
import { Checkout } from '@/screens/checkout';

export default function CheckoutRoute() {
  const p = useLocalSearchParams<{ slug: string; roomTypeId: string; checkIn: string; checkOut: string; guests?: string }>();
  return <Checkout slug={p.slug} roomTypeId={p.roomTypeId} checkIn={p.checkIn} checkOut={p.checkOut} guests={Number(p.guests ?? 2)} />;
}
