import { AccentPreset } from '../types';

export const lightColors = {
  background: '#F8F9FC',
  surface: '#FFFFFF',
  surfaceSecondary: '#F1F3F9',
  text: '#1A1D26',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  primary: '#6366F1',
  primaryLight: '#818CF8',
  accent: '#8B5CF6',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  border: '#E5E7EB',
  cardShadow: 'rgba(99, 102, 241, 0.12)',
  streak: '#F97316',
  xp: '#6366F1',
  locked: '#D1D5DB',
  overlay: 'rgba(15, 17, 23, 0.55)',
};

export const darkColors = {
  background: '#0C0C18',
  surface: '#15152A',
  surfaceSecondary: '#1E1E32',
  text: '#F0F0FA',
  textSecondary: '#8888A8',
  textMuted: '#82829E',
  primary: '#818CF8',
  primaryLight: '#A5B4FC',
  accent: '#A78BFA',
  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',
  border: '#2A2A40',
  cardShadow: 'rgba(99, 102, 241, 0.25)',
  streak: '#FB923C',
  xp: '#818CF8',
  locked: '#4B5563',
  overlay: 'rgba(0, 0, 0, 0.72)',
};

export type ThemeColors = typeof lightColors;

interface AccentPresetColors {
  name: string;
  /** Accent on light surfaces. White text on it meets WCAG AA (4.5:1). */
  primary: string;
  /** Accent on dark surfaces, balanced between white text on it and it as text. */
  primaryDark: string;
  primaryLight: string;
  accent: string;
  shadowRgb: string;
  /** Both stops keep white text at 4.5:1 or better. */
  gradient: readonly [string, string];
}

export const accentPresets: Record<AccentPreset, AccentPresetColors> = {
  cosmic: {
    name: 'Cosmic',
    primary: '#5B5EF0',
    primaryDark: '#6E71F3',
    primaryLight: '#818CF8',
    accent: '#8B5CF6',
    shadowRgb: '99, 102, 241',
    gradient: ['#5B5EF0', '#7C3AED'],
  },
  forest: {
    name: 'Forest',
    primary: '#15803D',
    primaryDark: '#17913F',
    primaryLight: '#22C55E',
    accent: '#059669',
    shadowRgb: '22, 163, 74',
    gradient: ['#15803D', '#047857'],
  },
  ocean: {
    name: 'Ocean',
    primary: '#0277B5',
    primaryDark: '#0284C7',
    primaryLight: '#0EA5E9',
    accent: '#0369A1',
    shadowRgb: '2, 132, 199',
    gradient: ['#0277B5', '#0E7490'],
  },
  ember: {
    name: 'Ember',
    primary: '#B45309',
    primaryDark: '#C2610A',
    primaryLight: '#F59E0B',
    accent: '#B45309',
    shadowRgb: '217, 119, 6',
    gradient: ['#B45309', '#C2410C'],
  },
  rose: {
    name: 'Rose',
    primary: '#E11D48',
    primaryDark: '#EA3A60',
    primaryLight: '#F43F5E',
    accent: '#BE123C',
    shadowRgb: '225, 29, 72',
    gradient: ['#E11D48', '#BE123C'],
  },
};
