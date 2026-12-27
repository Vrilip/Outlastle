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
    @if (streaks(); as streaks) {
      <h3>Streaks</h3>
      <dl class="streaks">
        <div app-streak-badge label="Current streak" [days]="streaks.current"></div>
        <div app-streak-badge label="Longest streak" [days]="streaks.longest"></div>
        <div app-streak-badge label="Perfect streak" [days]="streaks.perfect"></div>
      </dl>
      <p class="lede">
        A day counts toward the streak when at least one puzzle is solved. A perfect day needs all
        four modes solved.
      </p>
    }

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
  /** Holds the streaks. Null when it couldn't be loaded: the rest still shows. */
  readonly profile = input.required<Profile | null>();
  readonly results = input.required<readonly ResultRow[]>();
  readonly caption = input('Daily results by mode');

  private readonly today = todaysPuzzle().date;

  protected readonly streaks = computed(() => {
    const p = this.profile();
    if (!p) return null;
    return {
      current: shownStreak(p.current_streak, p.last_solved_date, this.today),
      longest: p.longest_streak,
      perfect: shownStreak(p.perfect_streak, p.last_perfect_date, this.today),
    };
  });
}
