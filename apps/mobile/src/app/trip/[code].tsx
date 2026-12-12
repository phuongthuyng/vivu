import { useLocalSearchParams } from 'expo-router';
import { Trip } from '@/screens/trip';

export default function TripRoute() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return <Trip code={code} />;
}
