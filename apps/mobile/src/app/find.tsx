import { Stack } from 'expo-router';
import { Find } from '@/screens/find';

export default function FindRoute() {
  return (
    <>
      <Stack.Screen options={{ title: 'Tìm khách sạn' }} />
      <Find />
    </>
  );
}
