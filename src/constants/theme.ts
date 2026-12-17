
import { Platform } from 'react-native';

// FLORÉ 전용 디자인 색상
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
};

// 화면 간격
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

// 모서리 둥글기
export const RADIUS = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
};

// Expo 기본 템플릿 호환 색상
export const Colors = {
  light: {
    text: '#252525',
    background: '#F8F5EF',
    tint: '#252525',
    icon: '#77736D',
    tabIconDefault: '#77736D',
    tabIconSelected: '#252525',
  },
  dark: {
    text: '#FFFFFF',
    background: '#252525',
    tint: '#FFFFFF',
    icon: '#9BAA92',
    tabIconDefault: '#9BAA92',
    tabIconSelected: '#FFFFFF',
  },
};

export type ThemeColor = keyof typeof Colors.light;

// Expo 기본 템플릿 호환 폰트
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
})!;

// Expo 기본 템플릿 호환 간격
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
  seven: 28,
  eight: 32,
  nine: 36,
  ten: 40,
};

// Expo 기본 템플릿 호환 반경
export const BorderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

export const THEME = {
  colors: COLORS,
  spacing: SPACING,
  radius: RADIUS,
};

export default THEME;
