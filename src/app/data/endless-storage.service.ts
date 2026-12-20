import { Service } from '@angular/core';
import { EndlessStreak, NO_STREAK } from '../game/endless';
import { ModeKey } from '../game/modes/mode';

/**
 * Keeps each mode's Endless streak in localStorage. Endless isn't saved to the
 * database, so the streak belongs to this device, for guests and players alike.
 */
@Service()
export class EndlessStorageService {
  load(mode: ModeKey): EndlessStreak {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(endlessKey(mode)) ?? 'null');
      return isStreak(parsed) ? parsed : NO_STREAK;
    } catch {
      return NO_STREAK;
    }
  }

  save(mode: ModeKey, streak: EndlessStreak): void {
    try {
      localStorage.setItem(endlessKey(mode), JSON.stringify(streak));
    } catch {
      // Storage full or blocked (private mode): the streak only lasts this visit.
    }
  }
}

function endlessKey(mode: ModeKey): string {
  return `outlastle:endless:${mode}`;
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
