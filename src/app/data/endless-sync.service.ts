import { inject, Service } from '@angular/core';
import { EndlessRound, EndlessStatRow } from '../game/endless';
import { ModeKey } from '../game/modes/mode';
import { EndlessStatsService } from './endless-stats.service';
import { EndlessStorageService } from './endless-storage.service';

/**
 * Sends a logged-in player's finished Endless rounds to the database. Rounds that
 * can't be sent stay on this device and go first next time, in the order they were
 * played, because the streak depends on the order.
 */
@Service()
export class EndlessSyncService {
  private readonly stats = inject(EndlessStatsService);
  private readonly storage = inject(EndlessStorageService);
  /** Ends when the newest call does, so rounds are never sent out of order. */
  private last: Promise<unknown> = Promise.resolve();

  /** Sends any unsent rounds, then `round`. Returns the player's row for the mode. */
  sync(userId: string, mode: ModeKey, round?: EndlessRound): Promise<EndlessStatRow | null> {
    const run = this.last.then(() => this.send(userId, mode, round));
    this.last = run.catch(() => undefined);
    return run;
  }

  private async send(
    userId: string,
    mode: ModeKey,
    round?: EndlessRound,
  ): Promise<EndlessStatRow | null> {
    let unsent = this.storage.loadUnsent(mode, userId);
    if (round) unsent = [...unsent, round];
    // Kept before sending, so refreshing can't undo giving up (sending it twice is harmless).
    // A solved round is only kept if sending fails: sent twice, it would count twice.
    if (round && !round.solved) this.storage.saveUnsent(mode, userId, unsent);

    let row: EndlessStatRow | undefined;
    while (unsent.length > 0) {
      const [next, ...rest] = unsent;
      try {
        row = await this.stats.record(mode, next.guesses, next.solved);
      } catch (e) {
        this.storage.saveUnsent(mode, userId, unsent);
        throw e;
      }
      unsent = rest;
      this.storage.saveUnsent(mode, userId, unsent);
    }
    return row ?? this.stats.get(userId, mode);
  }
}
