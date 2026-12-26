import { useMemo } from 'react';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { dateKey } from '../utils/dates';
import { computeStreak, StreakSummary } from '../utils/streak';

export function useStreak(): StreakSummary {
  const history = useAnalyticsStore((s) => s.dailyHistory);
  const today = dateKey();
  return useMemo(() => computeStreak(history, today), [history, today]);
}
