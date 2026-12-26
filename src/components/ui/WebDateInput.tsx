import { createElement } from 'react';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, TOUCH } from '../../theme/tokens';
import { FONTS } from '../../utils/typography';

interface WebDateInputProps {
  label: string;
  /** YYYY-MM-DD, or empty. */
  initialValue: string;
  min?: string;
  invalid?: boolean;
  /** Empty when the value is cleared or incomplete. */
  onChange: (value: string) => void;
}

/** The native date picker renders nothing in a browser, so web uses the browser's own. */
export function WebDateInput({ label, initialValue, min, invalid, onChange }: WebDateInputProps) {
  const { colors, isDark } = useTheme();
  return createElement('input', {
    type: 'date',
    min,
    'aria-label': label,
    'aria-invalid': invalid,
    // Uncontrolled: writing the value back while a year is half typed would clear the field.
    defaultValue: initialValue,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
    style: {
      boxSizing: 'border-box',
      width: '100%',
      minHeight: TOUCH,
      padding: '0 14px',
      border: `1.5px solid ${invalid ? colors.error : colors.border}`,
      borderRadius: RADIUS.control,
      backgroundColor: colors.surface,
      color: colors.text,
      colorScheme: isDark ? 'dark' : 'light',
      fontFamily: FONTS.bodyRegular,
      fontSize: 16,
    },
  });
}
