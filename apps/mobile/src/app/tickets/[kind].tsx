import { Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { Button } from '@/components/ui';
import { C } from '@/constants/theme';

const COPY = {
  flights: { title: 'Vé máy bay', icon: 'plane', path: '/flights' },
  bus: { title: 'Xe khách', icon: 'bus', path: '/bus' },
  train: { title: 'Tàu hoả', icon: 'train', path: '/train' },
} as const;

/** Bus/train/flight booking runs on the website for now; native screens are on the roadmap (M5 mobile). */
export default function TicketsRoute() {
  const { kind } = useLocalSearchParams<{ kind: keyof typeof COPY }>();
  const c = COPY[kind] ?? COPY.flights;
  const web = process.env.EXPO_PUBLIC_WEB_URL ?? 'http://localhost:3000';
  return (
    <View style={styles.wrap}>
      <Stack.Screen options={{ title: c.title }} />
      <View style={styles.icon}><Icon name={c.icon} size={40} color={C.inkBrand} /></View>
      <Text style={styles.title}>Đặt {c.title.toLowerCase()} trên Vivu</Text>
      <Text style={styles.sub}>Màn hình đặt {c.title.toLowerCase()} trong app đang được hoàn thiện. Bạn có thể đặt ngay trên website Vivu với cùng tài khoản.</Text>
      <Button title={`Mở ${c.title} trên web`} onPress={() => WebBrowser.openBrowserAsync(`${web}${c.path}`)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.canvas, padding: 24, gap: 14, justifyContent: 'center' },
  icon: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.brandSubtle, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: C.ink, textAlign: 'center' },
  sub: { fontSize: 14, color: C.inkSecondary, textAlign: 'center', lineHeight: 20 },
});
