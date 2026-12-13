// Pure helpers for the stats and home pages.
import { dateToDay } from '../core/puzzle-day';
import { MODE_KEYS, ModeKey } from './modes/mode';

/**
 * The streak to show. The database only updates a streak when a puzzle is solved,
 * so after a missed day the stored number is stale: show 0 once the last solved
 * day is older than yesterday. `today` and `lastDate` are "YYYY-MM-DD" (Skopje).
 */
export function shownStreak(streak: number, lastDate: string | null, today: string): number {
  if (lastDate === null) return 0;
  return dateToDay(today) - dateToDay(lastDate) <= 1 ? streak : 0;
}

/** One saved row of `game_results`, as the stats page reads it. */
export interface ResultRow {
  mode: ModeKey;
  puzzle_date: string;
  guesses: number;
  solved: boolean;
}

export interface ModeSummary {
  mode: ModeKey;
  solved: number;
  /** Average guesses per solved puzzle, or null if none solved yet. */
  averageGuesses: number | null;
  /** Fewest guesses in one solved puzzle, or null if none solved yet. */
  bestGuesses: number | null;
}

/** One summary per mode, in menu order, including modes with no results yet. */
export function summarizeByMode(rows: readonly ResultRow[]): ModeSummary[] {
  return MODE_KEYS.map((mode) => {
    const guesses = rows.filter((r) => r.mode === mode && r.solved).map((r) => r.guesses);
    if (guesses.length === 0) return { mode, solved: 0, averageGuesses: null, bestGuesses: null };
    const total = guesses.reduce((sum, g) => sum + g, 0);
    return {
      mode,
      solved: guesses.length,
      averageGuesses: Math.round((total / guesses.length) * 10) / 10,
      bestGuesses: Math.min(...guesses),
    };
  });
}

/** "1 day", "3 days". */
export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}
