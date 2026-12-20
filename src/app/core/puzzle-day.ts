// The puzzle day (in Skopje time) and the seeded daily answer pick.
// Everything here is pure, so every device computes the same answers.

export const PUZZLE_TIME_ZONE = 'Europe/Skopje';
const MS_PER_DAY = 86_400_000;

const skopjeFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: PUZZLE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The Skopje calendar date of an instant, as "YYYY-MM-DD" (en-CA formats dates that way). */
export function skopjeDate(now: Date): string {
  return skopjeFormat.format(now);
}

/** "YYYY-MM-DD" → whole days since 1970-01-01. */
export function dateToDay(isoDate: string): number {
  return Math.floor(Date.parse(`${isoDate}T00:00:00Z`) / MS_PER_DAY);
}

/** Whole days since 1970-01-01 → "YYYY-MM-DD". */
export function dayToDate(day: number): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" → "DD.MM.YYYY", for showing to the player. Never store or compare this form. */
export function displayDate(isoDate: string): string {
  return isoDate.split('-').reverse().join('.');
}

/** Day number that every device agrees on, whatever its own time zone. */
export function puzzleDay(now: Date): number {
  return dateToDay(skopjeDate(now));
}

/** Today's puzzle as both a day number (for picking answers) and a date (for the database). */
export function todaysPuzzle(now: Date = new Date()): { day: number; date: string } {
  const date = skopjeDate(now);
  return { day: dateToDay(date), date };
}

/** The first puzzle day. Day 0 of every mode's cycle. */
export const LAUNCH_DAY = dateToDay('2026-12-14');

/**
 * mulberry32: a tiny seeded pseudo-random generator.
 * The same seed always gives the same sequence of numbers in [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** Fisher–Yates shuffle driven by a seed. Returns a new array; the input is not changed. */
export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const result = [...items];
  const random = mulberry32(seed);
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Items with no addedOn count as added before launch, so they're in the first cycle. */
export const PRE_LAUNCH_DATE = '2026-12-13';

/**
 * The answer for a given day, in append-only cycles. Each cycle steps through its
 * pool once, one item per day, in an order shuffled with `seed + cycle number`.
 * A cycle's pool is every item added before the cycle starts, so an item added
 * today waits for the next cycle, and no past or current day's answer changes.
 * Never delete items: that would shrink an old cycle's pool and change its answers.
 */
export function pickDaily<T extends { id: string; addedOn?: string }>(
  pool: readonly T[],
  seed: number,
  day: number,
): T | undefined {
  const sorted = [...pool].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const poolBefore = (cycleStart: number) =>
    sorted.filter((item) => dateToDay(item.addedOn ?? PRE_LAUNCH_DATE) < cycleStart);

  let start = LAUNCH_DAY;
  let items = poolBefore(start);
  if (items.length === 0) return undefined;
  if (day < start) {
    const index = (((day - start) % items.length) + items.length) % items.length;
    return seededShuffle(items, seed)[index];
  }
  for (let cycle = 0; ; cycle++) {
    if (day < start + items.length) return seededShuffle(items, (seed + cycle) >>> 0)[day - start];
    start += items.length;
    items = poolBefore(start);
  }
}
