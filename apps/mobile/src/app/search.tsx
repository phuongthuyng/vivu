import { useLocalSearchParams } from 'expo-router';
import { Search } from '@/screens/search';

export default function SearchRoute() {
  const p = useLocalSearchParams<{ city?: string; checkIn: string; checkOut: string; guests?: string; types?: string }>();
  return <Search city={p.city} checkIn={p.checkIn} checkOut={p.checkOut} guests={Number(p.guests ?? 2)} types={p.types} />;
}
