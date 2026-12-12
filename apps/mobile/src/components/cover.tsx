import { StyleSheet, View, type ViewStyle } from 'react-native';

/** Illustrated placeholder (mirrors the Figma "Image" scenes) until partners upload real photos. */
const SCENES: Record<string, [string, string]> = {
  'da-lat': ['#B9C6E8', '#4E7D6A'],
  'phu-quoc': ['#7FD3F0', '#F2D7A0'],
  'hoi-an': ['#F7B267', '#8C4A2F'],
  'da-nang': ['#FFB38A', '#2A6F97'],
  'sa-pa': ['#C9E4CA', '#55828B'],
  'ha-long': ['#A8DADC', '#1D6A72'],
  'ha-noi': ['#F1E3D3', '#B5553C'],
  'nha-trang': ['#8FD6E1', '#1D6A72'],
  'hotel-room': ['#F1E3D3', '#C9A27E'],
  'resort-pool': ['#8FD6E1', '#F4E1B5'],
};

export function Cover({ scene, style }: { scene?: string | null; style?: ViewStyle }) {
  const [top, bottom] = SCENES[scene ?? ''] ?? ['#CFE8E6', '#00988F'];
  return (
    <View style={[styles.base, { backgroundColor: top }, style]}>
      <View style={styles.sun} />
      <View style={[styles.ground, { backgroundColor: bottom }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { overflow: 'hidden' },
  sun: { position: 'absolute', right: 18, top: 14, width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.7)' },
  ground: { position: 'absolute', left: -20, right: -20, bottom: -30, height: '60%', borderTopLeftRadius: 120, borderTopRightRadius: 160 },
});
