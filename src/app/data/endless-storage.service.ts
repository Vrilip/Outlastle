import { Service } from '@angular/core';
import { EndlessRound, EndlessStreak, NO_STREAK } from '../game/endless';
import { ModeKey } from '../game/modes/mode';

/**
 * Keeps each mode's Endless streak in localStorage. It's all a guest has. For a
 * logged-in player it's a stand-in for when the saved streak can't be loaded, next
 * to the rounds that couldn't be sent yet. Each account has its own; leave out
 * `userId` for a guest.
 */
@Service()
export class EndlessStorageService {
  load(mode: ModeKey, userId?: string): EndlessStreak {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(endlessKey(mode, userId)) ?? 'null');
      return isStreak(parsed) ? parsed : NO_STREAK;
    } catch {
      return NO_STREAK;
    }
  }

  save(mode: ModeKey, streak: EndlessStreak, userId?: string): void {
    try {
      localStorage.setItem(endlessKey(mode, userId), JSON.stringify(streak));
    } catch {
      // Storage full or blocked (private mode): the streak only lasts this visit.
    }
  }

  /** Finished rounds that haven't reached the database yet, oldest first. */
  loadUnsent(mode: ModeKey, userId: string): EndlessRound[] {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(unsentKey(mode, userId)) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter(isRound) : [];
    } catch {
      return [];
    }
  }

  saveUnsent(mode: ModeKey, userId: string, rounds: readonly EndlessRound[]): void {
    try {
      if (rounds.length === 0) localStorage.removeItem(unsentKey(mode, userId));
      else localStorage.setItem(unsentKey(mode, userId), JSON.stringify(rounds));
    } catch {
      // See save().
    }
  }
}

function endlessKey(mode: ModeKey, userId?: string): string {
  const guestKey = `outlastle:endless:${mode}`;
  return userId ? `${guestKey}:${userId}` : guestKey;
}

function unsentKey(mode: ModeKey, userId: string): string {
  return `${endlessKey(mode, userId)}:unsent`;
}

/** Only rounds the database accepts, so a hand-edited one can't block the rest. */
function isRound(value: unknown): value is EndlessRound {
  if (typeof value !== 'object' || value === null) return false;
  const { guesses, solved } = value as Record<string, unknown>;
  return (
    typeof solved === 'boolean' &&
    Number.isInteger(guesses) &&
    (guesses as number) >= (solved ? 1 : 0) &&
    (guesses as number) <= 1000
  );
}

/** Guards against old or hand-edited values in localStorage. */
function isStreak(value: unknown): value is EndlessStreak {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    Number.isInteger(v['current']) &&
    Number.isInteger(v['best']) &&
    typeof v['open'] === 'boolean' &&
    (v['current'] as number) >= 0 &&
    (v['best'] as number) >= (v['current'] as number)
  );
}
