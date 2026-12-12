import { color, radius, spacing } from '@vivu/design-tokens';

/** Light theme only (product decision: no dark mode). Values come from the shared Figma-mirrored tokens. */
export const C = {
  canvas: color.bg.canvas,
  surface: color.bg.surface,
  surfaceAlt: color.bg.surfaceAlt,
  brand: color.bg.brand,
  brandStrong: color.bg.brandStrong,
  brandSubtle: color.bg.brandSubtle,
  accent: color.bg.accent,
  accentSubtle: color.bg.accentSubtle,
  successSubtle: color.bg.successSubtle,
  dangerSubtle: color.bg.dangerSubtle,
  ink: color.text.primary,
  inkSecondary: color.text.secondary,
  inkTertiary: color.text.tertiary,
  inkBrand: color.text.brand,
  inkAccent: color.text.accent,
  inkSuccess: color.text.success,
  inkDanger: color.text.danger,
  line: color.border.default,
  rating: color.icon.rating,
} as const;

export const R = radius;
export const S = spacing;
