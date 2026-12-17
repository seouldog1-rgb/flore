
export const COLORS = {
  background: '#F8F5EF',
  text: '#252525',
  primary: '#252525',
  secondary: '#9BAA92',
  card: '#E9E4DA',
  accent: '#B89B91',
  white: '#FFFFFF',
  muted: '#77736D',
  border: '#D9D3C9',
  silhouette: '#A5A29C',
  success: '#72896C',
  error: '#B76E6E',
} as const;

export const FONTS = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
} as const;

export const THEME = {
  colors: COLORS,
  fonts: FONTS,
  spacing: SPACING,
  radius: RADIUS,
} as const;

export default THEME;
