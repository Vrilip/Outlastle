import { inject, Service } from '@angular/core';
import { AuthService } from '../core/auth.service';
import { dayToDate, todaysPuzzle } from '../core/puzzle-day';
import { MODE_KEYS } from '../game/modes/mode';
import { GuessStorageService } from './guess-storage.service';
import { ResultsService } from './results.service';

/**
 * Saves daily wins that are only on this device, such as ones solved as a guest
 * before logging in. The board saves its own win; this covers the player who
 * never goes back to it.
 */
@Service()
export class DailySyncService {
  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultsService);
  private readonly storage = inject(GuessStorageService);
  private running: { userId: string; done: Promise<void> } | null = null;

  /** Calls for the same player at the same time share one run. Rejects if a win can't be saved. */
  sync(userId: string): Promise<void> {
    if (this.running?.userId === userId) return this.running.done;
    const done = this.send(userId).finally(() => {
      if (this.running?.done === done) this.running = null;
    });
    this.running = { userId, done };
    return done;
  }

  private async send(userId: string): Promise<void> {
    const today = todaysPuzzle();
    let saved = false;
    try {
      // The database accepts yesterday too. It goes first, because the streak depends on the order.
      for (const date of [dayToDate(today.day - 1), today.date]) {
        const wins = MODE_KEYS.map((mode) => ({
          mode,
          guesses: this.storage.load(mode, date, userId).length,
        })).filter((w) => w.guesses > 0 && this.storage.isSolved(w.mode, date, userId));
        if (wins.length === 0) continue;

        const done = new Set((await this.results.list(userId, date)).map((row) => row.mode));
        for (const { mode, guesses } of wins) {
          if (done.has(mode)) continue;
          await this.results.saveWin(userId, mode, date, guesses);
          saved = true;
        }
      }
    } finally {
      // The streak trigger has changed the profile.
      if (saved) await this.auth.refreshProfile();
    }
  }
}
