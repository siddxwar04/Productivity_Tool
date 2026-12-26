import { TextStyle } from 'react-native';

export const FONTS = {
  headingBold: 'BricolageGrotesque_700Bold',
  bodyRegular: 'DMSans_400Regular',
  labelMedium: 'DMSans_500Medium',
  bodySemiBold: 'DMSans_600SemiBold',
  bodyBold: 'DMSans_700Bold',
} as const;

/** Large screen titles (ScreenHeader, hub titles, onboarding titles). */
export const SCREEN_TITLE = {
  fontFamily: FONTS.headingBold,
  letterSpacing: -0.5,
} as const;

/** Section headings (h2 level). */
export const SECTION_HEADING = {
  fontFamily: FONTS.headingBold,
  letterSpacing: -0.3,
} as const;

/** Screen/onboarding titles without extra letter-spacing (e.g. pre-styled). */
export const HEADING = {
  fontFamily: FONTS.headingBold,
} as const;

export const BODY = {
  fontFamily: FONTS.bodyRegular,
} as const;

export const LABEL = {
  fontFamily: FONTS.labelMedium,
} as const;

export const BADGE = {
  fontFamily: FONTS.labelMedium,
} as const;

export function bodyFontForWeight(weight: TextStyle['fontWeight']): string {
  const value = weight === 'bold' ? 700 : Number(weight) || 400;
  if (value >= 700) return FONTS.bodyBold;
  if (value >= 600) return FONTS.bodySemiBold;
  return value >= 500 ? FONTS.labelMedium : FONTS.bodyRegular;
}
