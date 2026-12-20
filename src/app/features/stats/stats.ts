import { Component, computed, inject, resource } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { todaysPuzzle } from '../../core/puzzle-day';
import { EndlessStatsService } from '../../data/endless-stats.service';
import { ResultsService } from '../../data/results.service';
import { shownStreak } from '../../game/stats';
import { AsyncState } from '../../shared/async-state/async-state';
import { EndlessSummary } from '../../shared/endless-summary/endless-summary';
import { ModeSummary } from '../../shared/mode-summary/mode-summary';
import { StreakBadge } from '../../shared/streak-badge/streak-badge';

/** The logged-in player's stats, in two parts: the daily puzzles and Endless mode. */
@Component({
  selector: 'app-stats',
  imports: [AsyncState, EndlessSummary, ModeSummary, StreakBadge],
  template: `
    <h1>My stats</h1>

    <section aria-labelledby="daily-heading">
      <h2 id="daily-heading">Daily puzzles</h2>
      <app-async-state
        [loading]="results.isLoading()"
        [error]="results.error() ? 'Could not load your daily stats. Check your connection.' : null"
        loadingText="Loading your daily stats…"
        (retry)="results.reload()"
      >
        <h3 id="streaks-heading">Streaks</h3>
        @if (auth.profile(); as profile) {
          <dl class="streaks">
            <div app-streak-badge label="Current streak" [days]="currentStreak()"></div>
            <div app-streak-badge label="Longest streak" [days]="profile.longest_streak"></div>
            <div app-streak-badge label="Perfect streak" [days]="perfectStreak()"></div>
          </dl>
          <p class="lede">
            A day counts toward your streak when you solve at least one puzzle. A perfect day needs
            all four modes solved.
          </p>
        } @else {
          <p>Your streaks couldn't be loaded.</p>
        }

        <h3 id="modes-heading">By mode</h3>
        <app-mode-summary [results]="rows()" caption="Your daily results by mode" />
      </app-async-state>
    </section>

    <section aria-labelledby="endless-heading">
      <h2 id="endless-heading">Endless</h2>
      <p class="lede">
        Endless rounds don't count for the daily streaks. A streak here is rounds solved in a row;
        giving up, or leaving a round after guessing, ends it.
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
  `,
  styles: `
    .streaks {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      margin: 0 0 0.5rem;
    }
  `,
})
export class Stats {
  protected readonly auth = inject(AuthService);
  private readonly resultsService = inject(ResultsService);
  private readonly endlessStats = inject(EndlessStatsService);
  private readonly today = todaysPuzzle().date;

  /** All the player's results. Also re-reads the profile, so the streaks are current. */
  protected readonly results = resource({
    params: () => this.auth.user()?.id,
    loader: async ({ params }) => {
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

  protected readonly currentStreak = computed(() => {
    const p = this.auth.profile();
    return p ? shownStreak(p.current_streak, p.last_solved_date, this.today) : 0;
  });

  protected readonly perfectStreak = computed(() => {
    const p = this.auth.profile();
    return p ? shownStreak(p.perfect_streak, p.last_perfect_date, this.today) : 0;
  });

  protected readonly rows = computed(() => (this.results.hasValue() ? this.results.value() : []));
}
