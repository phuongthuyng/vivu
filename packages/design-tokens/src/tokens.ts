/**
 * Single source of design tokens for web, back office and mobile.
 * Names follow the Figma "Color" collection (color/bg/*, color/text/*, …) so designers and developers speak the same language.
 */
export const color = {
  bg: {
    canvas: "#F7F8FA",
    surface: "#FFFFFF",
    surfaceAlt: "#F1F3F5",
    brand: "#00988F",
    brandStrong: "#00756E",
    brandSubtle: "#E6F5F4",
    accent: "#FF7A1A",
    accentSubtle: "#FFF4EC",
    dangerSubtle: "#FDECEC",
    successSubtle: "#E8F6EF",
    infoSubtle: "#EAF2FE",
  },
  text: {
    primary: "#121417",
    secondary: "#5F6770",
    tertiary: "#9AA1A9",
    onBrand: "#FFFFFF",
    brand: "#00807A",
    accent: "#E8620A",
    danger: "#D64545",
    success: "#12805C",
  },
  border: { default: "#E3E6EA", strong: "#C9CED4", brand: "#00988F", danger: "#D64545" },
  icon: { rating: "#F5A524" },
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 999 } as const;
export const spacing = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 } as const;
export const font = { family: "Be Vietnam Pro", weights: { regular: 400, medium: 500, semibold: 600, bold: 700, extrabold: 800 } } as const;

export const brand = { name: "Vivu", tagline: "Đi muôn nơi, vui muôn kiểu" } as const;
