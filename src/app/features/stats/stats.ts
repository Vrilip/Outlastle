import { Component, computed, inject, resource } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { DailySyncService } from '../../data/daily-sync.service';
import { EndlessStatsService } from '../../data/endless-stats.service';
import { ResultsService } from '../../data/results.service';
import { AsyncState } from '../../shared/async-state/async-state';
import { DailyStats } from '../../shared/daily-stats/daily-stats';
import { EndlessSummary } from '../../shared/endless-summary/endless-summary';
import { FriendsList } from './friends-list';

/**
 * The logged-in player's stats, in two parts (the daily puzzles and Endless mode),
 * with their friends down the right-hand eighth of the page.
 */
@Component({
  selector: 'app-stats',
  imports: [AsyncState, DailyStats, EndlessSummary, FriendsList],
  template: `
    <div class="stats-layout">
      <div class="stats-main">
        <h1>My stats</h1>

        <section aria-labelledby="daily-heading">
          <h2 id="daily-heading">Daily puzzles</h2>
          <app-async-state
            [loading]="results.isLoading()"
            [error]="
              results.error() ? 'Could not load your daily stats. Check your connection.' : null
            "
            loadingText="Loading your daily stats…"
            (retry)="results.reload()"
          >
            @if (!auth.profile()) {
              <div role="alert">
                <p>Your streaks couldn't be loaded.</p>
                <button type="button" (click)="auth.refreshProfile()">Try again</button>
              </div>
            } @else if (auth.profileError()) {
              <p>Your streaks couldn't be refreshed, so they may be out of date.</p>
            }
            <app-daily-stats
              [profile]="auth.profile()"
              [results]="rows()"
              caption="Your daily results by mode"
            />
          </app-async-state>
        </section>

        <section aria-labelledby="endless-heading">
          <h2 id="endless-heading">Endless</h2>
          <p class="lede">
            Endless rounds don't count for the daily streaks. A streak here is rounds solved in a
            row; giving up, or leaving a round after guessing, ends it.
          </p>
          <app-async-state
            [loading]="endless.isLoading()"
            [error]="
              endless.error() ? 'Could not load your Endless stats. Check your connection.' : null
            "
            loadingText="Loading your Endless stats…"
            (retry)="endless.reload()"
          >
            <app-endless-summary [rows]="endlessRows()" caption="Your Endless results by mode" />
          </app-async-state>
        </section>
      </div>

      <aside class="stats-friends" aria-labelledby="friends-heading">
        <app-friends-list />
      </aside>
    </div>
  `,
  styles: `
    .stats-layout {
      display: grid;
      grid-template-columns: minmax(0, 7fr) minmax(0, 1fr);
      gap: 1.5rem;
      align-items: start;
    }
    .stats-friends {
      padding-left: 1rem;
      border-left: 1px solid var(--border);
    }
    @media (max-width: 48rem) {
      .stats-layout {
        grid-template-columns: minmax(0, 1fr);
      }
      .stats-friends {
        padding: 1rem 0 0;
        border-left: none;
        border-top: 1px solid var(--border);
      }
    }
  `,
})
export class Stats {
  protected readonly auth = inject(AuthService);
  private readonly resultsService = inject(ResultsService);
  private readonly dailySync = inject(DailySyncService);
  private readonly endlessStats = inject(EndlessStatsService);

  /** All the player's results. Also re-reads the profile, so the streaks are current. */
  protected readonly results = resource({
    params: () => this.auth.user()?.id,
    loader: async ({ params }) => {
      // A win that still can't be saved shouldn't hide the saved ones.
      await this.dailySync.sync(params).catch(() => undefined);
      const [rows] = await Promise.all([
        this.resultsService.list(params),
        this.auth.refreshProfile(),
      ]);
      return rows;
    },
  });

  /** The player's Endless stats, one row per mode played. */
  protected readonly endless = resource({
    params: () => this.auth.user()?.id,
    loader: ({ params }) => this.endlessStats.list(params),
  });

  protected readonly endlessRows = computed(() =>
    this.endless.hasValue() ? this.endless.value() : [],
  );

  protected readonly rows = computed(() => (this.results.hasValue() ? this.results.value() : []));
}
