import { useLocalSearchParams } from 'expo-router';
import { Hotel } from '@/screens/hotel';
import { isoDay } from '@/lib/format';

export default function HotelRoute() {
  const p = useLocalSearchParams<{ slug: string; checkIn?: string; checkOut?: string; guests?: string }>();
  return <Hotel slug={p.slug} checkIn={p.checkIn ?? isoDay(14)} checkOut={p.checkOut ?? isoDay(16)} guests={Number(p.guests ?? 2)} />;
}
