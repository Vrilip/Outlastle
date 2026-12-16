import { dateToDay, dayToDate, displayDate, LAUNCH_DAY, pickDaily, puzzleDay, seededShuffle, skopjeDate } from './puzzle-day';

describe('puzzleDay', () => {
  // In December Skopje is UTC+1, so local midnight is 23:00 UTC the day before.
  it('is still the old day one second before midnight in Skopje', () => {
    expect(skopjeDate(new Date('2026-12-09T22:59:59Z'))).toBe('2026-12-09');
  });

  it('is the new day at midnight in Skopje', () => {
    expect(skopjeDate(new Date('2026-12-09T23:00:00Z'))).toBe('2026-12-10');
    expect(puzzleDay(new Date('2026-12-09T23:00:00Z'))).toBe(puzzleDay(new Date('2026-12-10T12:00:00Z')));
  });

  it('follows summer time (UTC+2)', () => {
    expect(skopjeDate(new Date('2026-07-01T21:59:59Z'))).toBe('2026-07-01');
    expect(skopjeDate(new Date('2026-07-01T22:00:00Z'))).toBe('2026-07-02');
  });

  it('gives a UTC-8 device the same day as a Skopje device', () => {
    // 15:30 on Dec 9 in California is 00:30 on Dec 10 in Skopje.
    const california = new Date('2026-12-09T15:30:00-08:00');
    const skopje = new Date('2026-12-10T00:30:00+01:00');
    expect(puzzleDay(california)).toBe(puzzleDay(skopje));
    expect(skopjeDate(california)).toBe('2026-12-10');
  });

  it('converts between day numbers and dates', () => {
    expect(dateToDay('1970-01-02')).toBe(1);
    expect(dayToDate(dateToDay('2026-12-14'))).toBe('2026-12-14');
  });

  it('shows dates as day, month, year', () => {
    expect(displayDate('2026-12-09')).toBe('09.12.2026');
  });
});

describe('seededShuffle', () => {
  const items = Array.from({ length: 20 }, (_, i) => i);

  it('gives the same order for the same seed', () => {
    expect(seededShuffle(items, 42)).toEqual(seededShuffle(items, 42));
  });

  it('gives a different order for a different seed', () => {
    expect(seededShuffle(items, 42)).not.toEqual(seededShuffle(items, 43));
  });

  it('keeps every item and leaves the input alone', () => {
    const copy = [...items];
    expect([...seededShuffle(items, 7)].sort((a, b) => a - b)).toEqual(items);
    expect(items).toEqual(copy);
  });
});

describe('pickDaily', () => {
  const pool = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id }));

  it('gives the same answer for the same day', () => {
    expect(pickDaily(pool, 1, LAUNCH_DAY + 3)).toEqual(pickDaily(pool, 1, LAUNCH_DAY + 3));
  });

  it('does not depend on the order the pool arrives in', () => {
    const reversed = [...pool].reverse();
    expect(pickDaily(reversed, 1, LAUNCH_DAY + 3)).toEqual(pickDaily(pool, 1, LAUNCH_DAY + 3));
  });

  it('does not repeat within one full cycle, then starts again', () => {
    const cycle = Array.from({ length: pool.length }, (_, i) => pickDaily(pool, 1, LAUNCH_DAY + i)?.id);
    expect(new Set(cycle).size).toBe(pool.length);
    expect(pickDaily(pool, 1, LAUNCH_DAY + pool.length)?.id).toBe(cycle[0]);
  });

  it('works for days before launch', () => {
    expect(pickDaily(pool, 1, LAUNCH_DAY - 1)).toBeDefined();
  });

  it('returns undefined for an empty pool', () => {
    expect(pickDaily([], 1, LAUNCH_DAY)).toBeUndefined();
  });
});
