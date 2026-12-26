import { Service } from '@angular/core';
import { ModeKey } from '../game/modes/mode';

/** A guest's key for one day and mode, with or without `:solved` or `:hint`. */
const GUEST_KEY = /^outlastle:\d{4}-\d{2}-\d{2}:(character|map|rig|amp)(:solved|:hint)?$/;

/**
 * Keeps today's guesses in localStorage, so a refresh doesn't wipe the board
 * and guests can't restart a puzzle by reloading. Each account has its own
 * guesses, so people sharing a browser don't get each other's wins. Leave out
 * `userId` for a guest.
 */
@Service()
export class GuessStorageService {
  load(mode: ModeKey, puzzleDate: string, userId?: string): string[] {
    try {
      const parsed: unknown = JSON.parse(
        localStorage.getItem(key(mode, puzzleDate, userId)) ?? '[]',
      );
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  }

  markHintShown(mode: ModeKey, puzzleDate: string, userId?: string): void {
    try {
      localStorage.setItem(hintKey(mode, puzzleDate, userId), '1');
    } catch {}
  }

  isHintShown(mode: ModeKey, puzzleDate: string, userId?: string): boolean {
    try {
      return localStorage.getItem(hintKey(mode, puzzleDate, userId)) === '1';
    } catch {
      return false;
    }
  }

  markSolved(mode: ModeKey, puzzleDate: string, userId?: string): void {
    try {
      localStorage.setItem(solvedKey(mode, puzzleDate, userId), '1');
    } catch {
      // See save().
    }
  }

  isSolved(mode: ModeKey, puzzleDate: string, userId?: string): boolean {
    try {
      return localStorage.getItem(solvedKey(mode, puzzleDate, userId)) === '1';
    } catch {
      return false;
    }
  }

  save(mode: ModeKey, puzzleDate: string, guessIds: readonly string[], userId?: string): void {
    try {
      localStorage.setItem(key(mode, puzzleDate, userId), JSON.stringify(guessIds));
    } catch {
      // Storage full or blocked (private mode): the game still works, it just won't survive a refresh.
    }
  }

  /**
   * Gives the games played as a guest to the account that just logged in, so a win can
   * still be saved. They stop being guest games, so the next account can't get them too.
   * A game the account already started on this device stays as it is.
   */
  claimGuestGames(userId: string): void {
    try {
      const guestKeys = Object.keys(localStorage).filter((k) => GUEST_KEY.test(k));
      const games = new Set(guestKeys.map((k) => k.replace(/:(solved|hint)$/, '')));
      for (const game of games) {
        const started = localStorage.getItem(`${game}:${userId}`) !== null;
        for (const suffix of ['', ':solved', ':hint']) {
          const value = localStorage.getItem(game + suffix);
          if (value !== null && !started) localStorage.setItem(`${game}:${userId}${suffix}`, value);
          localStorage.removeItem(game + suffix);
        }
      }
    } catch {
      // See save().
    }
  }
}

/** Whether today's puzzle was solved on this device. Lets the home page show it without loading the pool. */
export function solvedKey(mode: ModeKey, puzzleDate: string, userId?: string): string {
  return `${key(mode, puzzleDate, userId)}:solved`;
}

function key(mode: ModeKey, puzzleDate: string, userId?: string): string {
  const guestKey = `outlastle:${puzzleDate}:${mode}`;
  return userId ? `${guestKey}:${userId}` : guestKey;
}

function hintKey(mode: ModeKey, puzzleDate: string, userId?: string): string {
  return `${key(mode, puzzleDate, userId)}:hint`;
}
