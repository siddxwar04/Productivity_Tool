import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { MoodLevel } from '../../utils/moodHelpers';

/** How far the mouth bends: down for awful, up for great. */
const SMILE: Record<MoodLevel, number> = { 1: -7, 2: -3.5, 3: 0, 4: 3.5, 5: 7 };

/** Decoration only. Always sits next to the mood in words. */
export function MoodFace({ mood, color, size = 24 }: { mood: MoodLevel; color: string; size?: number }) {
  const bend = SMILE[mood] ?? 0;
  const ends = 15.5 - bend / 4;
  // The two extremes get an open mouth, so they stand apart from their neighbours at a small size.
  const open = Math.abs(bend) === 7;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Circle cx={12} cy={12} r={10.5} stroke={color} strokeWidth={1.5} />
      <Circle cx={8.5} cy={9.5} r={1.2} fill={color} />
      <Circle cx={15.5} cy={9.5} r={1.2} fill={color} />
      <Path
        d={`M7.5 ${ends} Q12 ${ends + bend} 16.5 ${ends}${open ? ' Z' : ''}`}
        fill={open ? color : 'none'}
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
