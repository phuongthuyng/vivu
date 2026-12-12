import { Stack } from 'expo-router';
import { Trips } from '@/screens/trips';

export default function TripsRoute() {
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Chuyến đi của tôi' }} />
      <Trips />
    </>
  );
}
