import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { displayDate, todaysPuzzle } from '../../core/puzzle-day';
import { EndlessStatsService } from '../../data/endless-stats.service';
import { ResultsService } from '../../data/results.service';
import { UsersService } from '../../data/users.service';
import { MODES } from '../../game/modes/mode';
import { shownStreak } from '../../game/stats';
import { AsyncState } from '../../shared/async-state/async-state';
import { DailyCharts } from '../../shared/daily-charts/daily-charts';
import { EndlessSummary } from '../../shared/endless-summary/endless-summary';
import { ModeSummary } from '../../shared/mode-summary/mode-summary';
import { StreakBadge } from '../../shared/streak-badge/streak-badge';

/** One user's streaks, results per mode and full history, for admins. */
@Component({
  selector: 'app-admin-user',
  imports: [AsyncState, DailyCharts, EndlessSummary, ModeSummary, RouterLink, StreakBadge],
  template: `
    <p><a routerLink="/admin">← All users</a></p>
    @if (!data.hasValue() || !data.value().user) {
      <!-- The username replaces this once it has loaded. -->
      <h1>User</h1>
    }
    <app-async-state
      [loading]="data.isLoading()"
      [error]="data.error() ? 'Could not load this user. Check your connection.' : null"
      [empty]="data.hasValue() && !data.value().user"
      loadingText="Loading the user…"
      emptyText="There is no user with this id."
      (retry)="data.reload()"
    >
      @if (data.hasValue() && data.value().user; as user) {
        <h1>{{ user.username }}</h1>
        <p class="lede">{{ user.role === 'admin' ? 'Admin' : 'Player' }}</p>

        <section aria-labelledby="user-streaks-heading">
          <h2 id="user-streaks-heading">Streaks</h2>
          <dl class="streaks">
            <div
              app-streak-badge
              label="Current streak"
              [days]="streak(user.current_streak, user.last_solved_date)"
            ></div>
            <div app-streak-badge label="Longest streak" [days]="user.longest_streak"></div>
            <div
              app-streak-badge
              label="Perfect streak"
              [days]="streak(user.perfect_streak, user.last_perfect_date)"
            ></div>
          </dl>
        </section>

        <section aria-labelledby="user-modes-heading">
          <h2 id="user-modes-heading">By mode</h2>
          <app-mode-summary [results]="data.value().results" caption="Daily results by mode" />
        </section>

        <section aria-labelledby="user-guesses-heading">
          <h2 id="user-guesses-heading">Guesses</h2>
          <app-daily-charts [results]="data.value().results" />
        </section>

        <section aria-labelledby="user-endless-heading">
          <h2 id="user-endless-heading">Endless</h2>
          <app-endless-summary [rows]="data.value().endless" caption="Endless results by mode" />
        </section>

        <section aria-labelledby="user-history-heading">
          <h2 id="user-history-heading">History</h2>
          @if (history().length === 0) {
            <p>No puzzles solved yet.</p>
          } @else {
            <div
              class="table-scroll"
              role="region"
              aria-label="Solved puzzles, newest first"
              tabindex="0"
            >
              <table class="data-table">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Mode</th>
                    <th scope="col">Guesses</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of history(); track row.key) {
                    <tr>
                      <td>{{ row.date }}</td>
                      <td>{{ row.mode }}</td>
                      <td>{{ row.guesses }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }
    </app-async-state>
  `,
  styles: `
    .streaks {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      margin: 0;
    }
  `,
})
export class AdminUser {
  /** Bound from the `:id` route parameter. */
  readonly id = input.required<string>();

  private readonly users = inject(UsersService);
  private readonly results = inject(ResultsService);
  private readonly endlessStats = inject(EndlessStatsService);
  private readonly today = todaysPuzzle().date;

  protected readonly data = resource({
    params: () => this.id(),
    loader: async ({ params }) => {
      const user = await this.users.get(params);
      if (!user) return { user, results: [], endless: [] };
      const [results, endless] = await Promise.all([
        this.results.list(params),
        this.endlessStats.list(params),
      ]);
      return { user, results, endless };
    },
  });

  /** Newest first. */
  protected readonly history = computed(() =>
    (this.data.hasValue() ? this.data.value().results : [])
      .filter((r) => r.solved)
      .map((r) => ({
        key: `${r.puzzle_date}-${r.mode}`,
        date: displayDate(r.puzzle_date),
        mode: MODES[r.mode].title,
        guesses: r.guesses,
        sort: r.puzzle_date,
      }))
      .sort((a, b) => (a.sort < b.sort ? 1 : a.sort > b.sort ? -1 : 0)),
  );

  protected streak(days: number, lastDate: string | null): number {
    return shownStreak(days, lastDate, this.today);
  }
}
