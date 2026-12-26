const NAMES: Record<string, string> = {
  '#6366F1': 'Indigo',
  '#14B8A6': 'Teal',
  '#F59E0B': 'Amber',
  '#EF4444': 'Red',
  '#8B5CF6': 'Purple',
  '#EC4899': 'Pink',
  '#10B981': 'Green',
  '#3B82F6': 'Blue',
  '#6EE7B7': 'Mint',
  '#60A5FA': 'Light blue',
  '#A78BFA': 'Lavender',
  '#FCD34D': 'Yellow',
  '#FB923C': 'Orange',
  '#F472B6': 'Light pink',
};

/** Spoken name for a colour swatch. */
export function colorName(hex: string): string {
  return NAMES[hex.toUpperCase()] ?? hex;
}
