import { Image, type ImageStyle } from 'expo-image';
import type { StyleProp } from 'react-native';
import { SCENE_FOR } from '@vivu/design-tokens/icons';

/** Destination illustrations exported from the Figma "Image" component (WebP, 3x). */
const SCENES: Record<string, number> = {
  'ha-long': require('@/assets/images/scenes/ha-long.webp'),
  'da-lat': require('@/assets/images/scenes/da-lat.webp'),
  'phu-quoc': require('@/assets/images/scenes/phu-quoc.webp'),
  'hoi-an': require('@/assets/images/scenes/hoi-an.webp'),
  'sa-pa': require('@/assets/images/scenes/sa-pa.webp'),
  'da-nang': require('@/assets/images/scenes/da-nang.webp'),
  'hotel-room': require('@/assets/images/scenes/hotel-room.webp'),
  'resort-pool': require('@/assets/images/scenes/resort-pool.webp'),
};

export function Cover({ scene, style }: { scene?: string | null; style?: StyleProp<ImageStyle> }) {
  const key = SCENE_FOR[scene ?? ''] ?? 'hotel-room';
  return <Image source={SCENES[key]} style={[{ width: '100%', height: '100%' }, style]} contentFit="cover" transition={150} />;
}
