import { Service } from '@angular/core';
import { ModeKey } from '../game/modes/mode';

/**
 * Keeps today's guesses in localStorage, so a refresh doesn't wipe the board
 * and guests can't restart a puzzle by reloading.
 */
@Service()
export class GuessStorageService {
  load(mode: ModeKey, puzzleDate: string): string[] {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key(mode, puzzleDate)) ?? '[]');
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  }

  markHintShown(mode: ModeKey, puzzleDate: string): void {
    try {
      localStorage.setItem(hintKey(mode, puzzleDate), '1');
    } catch {}
  }

  isHintShown(mode: ModeKey, puzzleDate: string): boolean {
    try {
      return localStorage.getItem(hintKey(mode, puzzleDate)) === '1';
    } catch {
      return false;
    }
  }

  markSolved(mode: ModeKey, puzzleDate: string): void {
    try {
      localStorage.setItem(solvedKey(mode, puzzleDate), '1');
    } catch {
      // See save().
    }
  }

  isSolved(mode: ModeKey, puzzleDate: string): boolean {
    try {
      return localStorage.getItem(solvedKey(mode, puzzleDate)) === '1';
    } catch {
      return false;
    }
  }

  save(mode: ModeKey, puzzleDate: string, guessIds: readonly string[]): void {
    try {
      localStorage.setItem(key(mode, puzzleDate), JSON.stringify(guessIds));
    } catch {
      // Storage full or blocked (private mode): the game still works, it just won't survive a refresh.
    }
  }
}

/** Whether today's puzzle was solved on this device. Lets the home page show it without loading the pool. */
export function solvedKey(mode: ModeKey, puzzleDate: string): string {
  return `${key(mode, puzzleDate)}:solved`;
}

function key(mode: ModeKey, puzzleDate: string): string {
  return `outlastle:${puzzleDate}:${mode}`;
}

function hintKey(mode: ModeKey, puzzleDate: string): string {
  return `${key(mode, puzzleDate)}:hint`;
}
