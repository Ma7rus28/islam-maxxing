import { addDays, dayKey, daysBetween } from '../day';

describe('dayKey', () => {
  it('uses the local calendar day at 23:59 and 00:01', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(dayKey(new Date(2026, 0, 6, 0, 1))).toBe('2026-01-06');
  });
});

describe('addDays', () => {
  it('crosses month, year and leap day boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('daysBetween', () => {
  it('counts whole days across a DST change', () => {
    // 2026-03-08 is 23 hours long in New York (npm test sets TZ).
    expect(new Date(2026, 2, 9).getTime() - new Date(2026, 2, 7).getTime()).toBe(47 * 3600 * 1000);
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
  });
  it('is negative when the second day is earlier', () => {
    expect(daysBetween('2026-03-09', '2026-03-07')).toBe(-2);
  });
});
