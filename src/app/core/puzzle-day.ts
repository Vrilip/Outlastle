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

/**
 * The answer for a given day: sort the pool by id (so database order doesn't matter),
 * shuffle it with the mode's fixed seed, then step through it one item per day.
 * Every item comes up once before any repeats.
 *
 * Known problem (see DEVLOG): adding an item to the pool changes the shuffle,
 * and so changes past and future answers.
 */
export function pickDaily<T extends { id: string }>(pool: readonly T[], seed: number, day: number): T | undefined {
  if (pool.length === 0) return undefined;
  const sorted = [...pool].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const shuffled = seededShuffle(sorted, seed);
  const index = (((day - LAUNCH_DAY) % shuffled.length) + shuffled.length) % shuffled.length;
  return shuffled[index];
}
