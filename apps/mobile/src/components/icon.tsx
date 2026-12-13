import Svg, { Path } from 'react-native-svg';
import { FILLED_ICONS, ICONS, type IconName } from '@vivu/design-tokens/icons';
import { C } from '@/constants/theme';

/** Figma icon set rendered natively with react-native-svg (same path data as the website). */
export function Icon({ name, size = 22, color = C.ink, strokeWidth = 2 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const filled = FILLED_ICONS.includes(name);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {ICONS[name].map((d, i) =>
        filled ? (
          <Path key={i} d={d} fill={color} />
        ) : (
          <Path key={i} d={d} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        ),
      )}
    </Svg>
  );
}
