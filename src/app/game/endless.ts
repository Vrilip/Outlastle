// Pure helpers for Endless mode.
import { MODE_KEYS, ModeKey } from './modes/mode';

/**
 * A random answer for an Endless round, never the same as the last one when there's
 * another to choose. `random` is there so tests can pass a fixed number.
 */
export function randomAnswer<T extends { id: string }>(
  items: readonly T[],
  previousId: string | null,
  random: () => number = Math.random,
): T | undefined {
  const choices = items.length > 1 ? items.filter((item) => item.id !== previousId) : items;
  return choices[Math.floor(random() * choices.length)];
}

/**
 * One mode's Endless streak: rounds solved in a row. `open` means a round has guesses
 * but isn't finished, so leaving it can count as giving up.
 */
export interface EndlessStreak {
  current: number;
  best: number;
  open: boolean;
}

export const NO_STREAK: EndlessStreak = { current: 0, best: 0, open: false };

/**
 * The streak when the page opens. A round left unfinished last time counts as given up,
 * so refreshing can't skip a hard round.
 */
export function resumeStreak(streak: EndlessStreak): EndlessStreak {
  return streak.open ? { ...streak, current: 0, open: false } : streak;
}

/** The streak after a guess: a correct one adds a solved round, a wrong one leaves the round open. */
export function afterGuess(streak: EndlessStreak, correct: boolean): EndlessStreak {
  if (!correct) return { ...streak, open: true };
  const current = streak.current + 1;
  return { current, best: Math.max(streak.best, current), open: false };
}

/** The streak after giving up: back to 0, the best stays. */
export function afterGiveUp(streak: EndlessStreak): EndlessStreak {
  return { ...streak, current: 0, open: false };
}

/** A finished Endless round: solved, or given up. */
export interface EndlessRound {
  guesses: number;
  solved: boolean;
}

/** One row of `endless_stats`: a player's Endless numbers for one mode. */
export interface EndlessStatRow {
  mode: ModeKey;
  rounds_solved: number;
  total_guesses: number;
  current_streak: number;
  best_streak: number;
}

export interface EndlessSummary {
  mode: ModeKey;
  solved: number;
  /** Average guesses per solved round, to one decimal, or null if none solved yet. */
  averageGuesses: number | null;
  bestStreak: number;
}

/** One Endless summary per mode, in menu order, including modes never played. */
export function summarizeEndless(rows: readonly EndlessStatRow[]): EndlessSummary[] {
  return MODE_KEYS.map((mode) => {
    const row = rows.find((r) => r.mode === mode);
    if (!row || row.rounds_solved === 0) {
      return { mode, solved: 0, averageGuesses: null, bestStreak: row?.best_streak ?? 0 };
    }
    return {
      mode,
      solved: row.rounds_solved,
      averageGuesses: Math.round((row.total_guesses / row.rounds_solved) * 10) / 10,
      bestStreak: row.best_streak,
    };
  });
}

/** The streak to show from a saved row; no row yet means nothing played. */
export function streakFromRow(row: EndlessStatRow | null): EndlessStreak {
  return row ? { current: row.current_streak, best: row.best_streak, open: false } : NO_STREAK;
}
