import { dateKey, shiftDateKey } from '../src/utils/dates';
import { computeStreak } from '../src/utils/streak';

describe('dateKey', () => {
  it('uses the local day, not the UTC day', () => {
    // 1:00 am on 5 March in India is still 4 March in UTC.
    const earlyMorning = new Date('2026-03-04T19:30:00Z');
    expect(earlyMorning.toISOString().slice(0, 10)).toBe('2026-03-04');
    expect(dateKey(earlyMorning)).toBe('2026-03-05');
  });

  it('shifts across month, year and leap-day boundaries', () => {
    expect(shiftDateKey('2026-01-01', -1)).toBe('2025-12-31');
    expect(shiftDateKey('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('computeStreak', () => {
  it('is zero for a new user', () => {
    expect(computeStreak({}, '2026-03-05')).toEqual({ current: 0, longest: 0, lastCompletedDate: '' });
  });

  it('counts consecutive days ending today', () => {
    const history = { '2026-03-03': 25, '2026-03-04': 50, '2026-03-05': 25 };
    expect(computeStreak(history, '2026-03-05').current).toBe(3);
  });

  it('stays alive when today has no study yet', () => {
    expect(computeStreak({ '2026-03-03': 25, '2026-03-04': 25 }, '2026-03-05').current).toBe(2);
  });

  it('drops to zero after a missed day but keeps the longest run', () => {
    const history = { '2026-03-01': 25, '2026-03-02': 25, '2026-03-03': 25 };
    expect(computeStreak(history, '2026-03-05')).toMatchObject({ current: 0, longest: 3 });
  });

  it('ignores days with no minutes', () => {
    const history = { '2026-03-03': 25, '2026-03-04': 0, '2026-03-05': 25 };
    expect(computeStreak(history, '2026-03-05').current).toBe(1);
  });
});
