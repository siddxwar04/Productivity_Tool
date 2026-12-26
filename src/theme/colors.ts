import { AccentPreset } from '../types';

/**
 * Ink on paper, plus one highlighter. The highlighter only ever means
 * "done" or "progress", so it never decorates anything else.
 */
export const lightColors = {
  background: '#F7F9FB',
  surface: '#FFFFFF',
  surfaceSecondary: '#EBEFF5',
  text: '#14213D',
  textSecondary: '#56627A',
  textMuted: '#5F6B81',
  /** Buttons and other controls you act on. */
  primary: '#14213D',
  onPrimary: '#F7F9FB',
  highlight: '#FFE45C',
  onHighlight: '#14213D',
  success: '#1B7A4B',
  warning: '#955800',
  error: '#BE2A36',
  onError: '#FFFFFF',
  border: '#D8DFE8',
  /** Outlines of inputs and choices. Darker than ruled lines so controls are easy to find. */
  controlBorder: '#7F8BA3',
  overlay: 'rgba(20, 33, 61, 0.55)',
};

export type ThemeColors = typeof lightColors;

export const darkColors: ThemeColors = {
  background: '#111A2E',
  surface: '#19243D',
  surfaceSecondary: '#23304D',
  text: '#EEF2FA',
  textSecondary: '#A9B5CB',
  textMuted: '#97A4BD',
  primary: '#EEF2FA',
  onPrimary: '#111A2E',
  highlight: '#FFE45C',
  onHighlight: '#14213D',
  success: '#6BD19B',
  warning: '#F2B84B',
  error: '#FF8E8E',
  onError: '#111A2E',
  border: '#2D3A57',
  controlBorder: '#7383A8',
  overlay: 'rgba(5, 9, 20, 0.72)',
};

/** Keys predate the highlighters and are what saved settings contain. */
export const highlighters: Record<AccentPreset, { name: string; color: string }> = {
  cosmic: { name: 'Yellow', color: '#FFE45C' },
  forest: { name: 'Green', color: '#A9EE9B' },
  ocean: { name: 'Blue', color: '#A3DAFF' },
  ember: { name: 'Orange', color: '#FFC27A' },
  rose: { name: 'Pink', color: '#FFB5D2' },
};
