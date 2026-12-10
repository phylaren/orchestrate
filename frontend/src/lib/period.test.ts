import { describe, expect, it } from 'vitest';
import { currentMonth, isValidPeriod, lastDays, periodToInstants, toDateInput } from './period';

describe('period helpers', () => {
  const today = new Date(2026, 11, 10, 15, 30);

  it('formats a date for date inputs', () => {
    expect(toDateInput(today)).toBe('2026-12-10');
  });

  it('builds a period of the last days including today', () => {
    expect(lastDays(7, today)).toEqual({ from: '2026-12-04', to: '2026-12-10' });
  });

  it('starts the current month on its first day', () => {
    expect(currentMonth(today)).toEqual({ from: '2026-12-01', to: '2026-12-10' });
  });

  it('makes the end of the period exclusive', () => {
    const { from, to } = periodToInstants({ from: '2026-12-01', to: '2026-12-01' });
    expect(new Date(to).getTime() - new Date(from).getTime()).toBe(24 * 60 * 60 * 1000);
  });

  it('rejects an inverted or empty period', () => {
    expect(isValidPeriod({ from: '2026-12-10', to: '2026-12-01' })).toBe(false);
    expect(isValidPeriod({ from: '', to: '2026-12-01' })).toBe(false);
    expect(isValidPeriod({ from: '2026-12-01', to: '2026-12-01' })).toBe(true);
  });
});
