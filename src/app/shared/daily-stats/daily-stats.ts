import { Component, computed, input } from '@angular/core';
import { Profile } from '../../core/auth.service';
import { todaysPuzzle } from '../../core/puzzle-day';
import { ResultRow, shownStreak } from '../../game/stats';
import { ActivityCalendar } from '../activity-calendar/activity-calendar';
import { DailyCharts } from '../daily-charts/daily-charts';
import { ModeSummary } from '../mode-summary/mode-summary';
import { StreakBadge } from '../streak-badge/streak-badge';

/**
 * A player's daily-puzzle stats: their streaks, an activity calendar,
 * their results by mode, then charts of their guesses.
 * Used on /stats and on a friend's stats page, under an h2.
 */
@Component({
  selector: 'app-daily-stats',
  imports: [ActivityCalendar, DailyCharts, ModeSummary, StreakBadge],
  template: `
    <h3>Streaks</h3>
    <dl class="streaks">
      <div app-streak-badge label="Current streak" [days]="currentStreak()"></div>
      <div app-streak-badge label="Longest streak" [days]="profile().longest_streak"></div>
      <div app-streak-badge label="Perfect streak" [days]="perfectStreak()"></div>
    </dl>
    <p class="lede">
      A day counts toward the streak when at least one puzzle is solved. A perfect day needs all
      four modes solved.
    </p>

    <h3>Activity</h3>
    <app-activity-calendar [results]="results()" />

    <h3>By mode</h3>
    <app-mode-summary [results]="results()" [caption]="caption()" />

    <h3>Guesses</h3>
    <app-daily-charts [results]="results()" />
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
export class DailyStats {
  readonly profile = input.required<Profile>();
  readonly results = input.required<readonly ResultRow[]>();
  readonly caption = input('Daily results by mode');

  private readonly today = todaysPuzzle().date;

  protected readonly currentStreak = computed(() =>
    shownStreak(this.profile().current_streak, this.profile().last_solved_date, this.today),
  );

  protected readonly perfectStreak = computed(() =>
    shownStreak(this.profile().perfect_streak, this.profile().last_perfect_date, this.today),
  );
}
