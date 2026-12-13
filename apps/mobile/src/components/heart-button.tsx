import { Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C } from '@/constants/theme';
import { useFavorites } from '@/lib/favorites';

const HEART = 'M12 20.5L4.5 13C3 11.5 2 10 2 8.2C2 5.3 4.3 3 7.2 3C9.1 3 10.5 3.9 12 5.5C13.5 3.9 14.9 3 16.8 3C19.7 3 22 5.3 22 8.2C22 10 21 11.5 19.5 13L12 20.5Z';

export function HeartButton({ propertyId, size = 36 }: { propertyId: string; size?: number }) {
  const fav = useFavorites();
  const saved = fav.isSaved(propertyId);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Bỏ lưu' : 'Lưu chỗ ở'}
      hitSlop={8}
      onPress={() => fav.toggle(propertyId)}
      style={[styles.btn, { width: size, height: size, borderRadius: size / 2 }]}>
      <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">
        <Path d={HEART} fill={saved ? C.inkDanger : 'none'} stroke={saved ? C.inkDanger : C.ink} strokeWidth={2} strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
});
