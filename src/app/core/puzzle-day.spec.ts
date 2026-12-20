import {
  dateToDay,
  dayToDate,
  displayDate,
  LAUNCH_DAY,
  pickDaily,
  puzzleDay,
  seededShuffle,
  skopjeDate,
} from './puzzle-day';

describe('puzzleDay', () => {
  // In December Skopje is UTC+1, so local midnight is 23:00 UTC the day before.
  it('is still the old day one second before midnight in Skopje', () => {
    expect(skopjeDate(new Date('2026-12-09T22:59:59Z'))).toBe('2026-12-09');
  });

  it('is the new day at midnight in Skopje', () => {
    expect(skopjeDate(new Date('2026-12-09T23:00:00Z'))).toBe('2026-12-10');
    expect(puzzleDay(new Date('2026-12-09T23:00:00Z'))).toBe(
      puzzleDay(new Date('2026-12-10T12:00:00Z')),
    );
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

  it('adding an item never changes a past or current-cycle answer', () => {
    const today = LAUNCH_DAY + 3;
    const before = Array.from(
      { length: pool.length },
      (_, i) => pickDaily(pool, 1, LAUNCH_DAY + i)?.id,
    );
    const grown = [...pool, { id: 'new', addedOn: dayToDate(today) }];
    const after = Array.from(
      { length: pool.length },
      (_, i) => pickDaily(grown, 1, LAUNCH_DAY + i)?.id,
    );
    expect(after).toEqual(before);
  });

  it('a new item joins in the next cycle', () => {
    const grown = [...pool, { id: 'new', addedOn: dayToDate(LAUNCH_DAY + 3) }];
    const secondCycle = Array.from(
      { length: grown.length },
      (_, i) => pickDaily(grown, 1, LAUNCH_DAY + pool.length + i)?.id,
    );
    expect(secondCycle).toContain('new');
    expect(new Set(secondCycle).size).toBe(grown.length);
  });

  it('keeps the first cycle the same as before the change', () => {
    // Same seed and same items as the old version, so today's answers don't move.
    const sorted = [...pool].sort((a, b) => (a.id < b.id ? -1 : 1));
    expect(pickDaily(pool, 1, LAUNCH_DAY + 2)).toEqual(seededShuffle(sorted, 1)[2]);
  });

  it('gives the same answer for the same day', () => {
    expect(pickDaily(pool, 1, LAUNCH_DAY + 3)).toEqual(pickDaily(pool, 1, LAUNCH_DAY + 3));
  });

  it('does not depend on the order the pool arrives in', () => {
    const reversed = [...pool].reverse();
    expect(pickDaily(reversed, 1, LAUNCH_DAY + 3)).toEqual(pickDaily(pool, 1, LAUNCH_DAY + 3));
  });

  it('does not repeat within a cycle, and the next cycle has every item again', () => {
    const ids = (from: number) =>
      Array.from({ length: pool.length }, (_, i) => pickDaily(pool, 1, from + i)?.id);
    expect(new Set(ids(LAUNCH_DAY)).size).toBe(pool.length);
    expect(new Set(ids(LAUNCH_DAY + pool.length)).size).toBe(pool.length);
  });

  it('works for days before launch', () => {
    expect(pickDaily(pool, 1, LAUNCH_DAY - 1)).toBeDefined();
  });

  it('returns undefined for an empty pool', () => {
    expect(pickDaily([], 1, LAUNCH_DAY)).toBeUndefined();
  });
});
