/**
 * Design tokens for Unsaid.
 * Calm. Human. Private.
 *
 * Colors are intentionally muted. Surfaces use warm off-whites.
 * Emotion accents are derived once and referenced everywhere.
 */

export const palette = {
  // Base
  background: '#FAF7F2', // warm off-white
  surface: '#FFFFFF',
  surfaceMuted: '#F3EFE8',
  surfaceSunken: '#ECE7DD',
  border: '#E7E1D5',
  borderStrong: '#D6CFBF',

  // Text
  text: '#1F1B16', // deep charcoal
  textMuted: '#6B655A',
  textSubtle: '#8E8775',
  textInverse: '#FAF7F2',

  // Brand
  brand: '#3F4A4F', // deep slate
  brandSoft: '#5A6A6F',
  brandInk: '#1F1B16',

  // States
  success: '#5C7F66',
  warning: '#B58A4A',
  danger: '#A85A55',
  info: '#6A7C8A',

  // Emotion accents (muted, not saturated)
  sad: '#7A8FA8',
  lonely: '#8C82A6',
  anxious: '#B58A4A',
  angry: '#A85A55',
  overwhelmed: '#9A7E7E',
  heartbroken: '#B07A85',
  confused: '#8A8576',
  hopeful: '#7E9678',
  happy: '#C9A66B',
  grateful: '#7E8F6F',
  proud: '#9A8FB0',
  calm: '#A8A0B8',
  excited: '#C9925E',
  numb: '#9C9A8E',
} as const;

export const radii = {
  xs: '6px',
  sm: '10px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '32px',
  pill: '9999px',
} as const;

export const space = {
  0: '0',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  7: '32px',
  8: '40px',
  9: '48px',
  10: '64px',
  11: '80px',
  12: '96px',
} as const;

export const typography = {
  fontSans:
    "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  fontDisplay:
    "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  fontMono:
    "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace",
} as const;

export const shadows = {
  none: 'none',
  xs: '0 1px 2px rgba(31, 27, 22, 0.04)',
  sm: '0 2px 6px rgba(31, 27, 22, 0.05), 0 1px 2px rgba(31, 27, 22, 0.04)',
  md: '0 6px 16px rgba(31, 27, 22, 0.06), 0 2px 4px rgba(31, 27, 22, 0.04)',
  lg: '0 16px 40px rgba(31, 27, 22, 0.08), 0 4px 12px rgba(31, 27, 22, 0.04)',
  glow: '0 0 0 1px rgba(255, 255, 255, 0.6) inset, 0 12px 32px rgba(31, 27, 22, 0.06)',
} as const;

export const motion = {
  durationFast: 150,
  duration: 220,
  durationSlow: 360,
  durationEmotional: 520,
  easeStandard: 'cubic-bezier(0.2, 0, 0, 1)',
  easeEmphasized: 'cubic-bezier(0.3, 0, 0, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
} as const;

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type Palette = typeof palette;
export type Radii = typeof radii;
export type Space = typeof space;
