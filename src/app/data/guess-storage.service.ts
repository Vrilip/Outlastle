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
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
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

function key(mode: ModeKey, puzzleDate: string): string {
  return `outlastle:${puzzleDate}:${mode}`;
}
