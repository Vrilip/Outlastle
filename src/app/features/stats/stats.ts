import { Component, computed, inject, resource } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { todaysPuzzle } from '../../core/puzzle-day';
import { ResultsService } from '../../data/results.service';
import { shownStreak } from '../../game/stats';
import { AsyncState } from '../../shared/async-state/async-state';
import { ModeSummary } from '../../shared/mode-summary/mode-summary';
import { StreakBadge } from '../../shared/streak-badge/streak-badge';

/** The logged-in player's streaks and a summary of their results per mode. */
@Component({
  selector: 'app-stats',
  imports: [AsyncState, ModeSummary, StreakBadge],
  template: `
    <h1>My stats</h1>
    <app-async-state
      [loading]="results.isLoading()"
      [error]="results.error() ? 'Could not load your stats. Check your connection.' : null"
      loadingText="Loading your stats…"
      (retry)="results.reload()"
    >
      <section aria-labelledby="streaks-heading">
        <h2 id="streaks-heading">Streaks</h2>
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
      </section>

      <section aria-labelledby="modes-heading">
        <h2 id="modes-heading">By mode</h2>
        <app-mode-summary [results]="rows()" caption="Your results by mode" />
      </section>
    </app-async-state>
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
