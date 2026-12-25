import { Component, computed, input } from '@angular/core';
import { MODES } from '../../game/modes/mode';
import { guessDistribution, ResultRow, summarizeByMode } from '../../game/stats';
import { ChartBar, StatsChart } from '../stats-chart/stats-chart';

/** Two charts of a player's daily results: average guesses per mode, and the guess distribution. */
@Component({
  selector: 'app-daily-charts',
  imports: [StatsChart],
  template: `
    @if (hasSolved()) {
      <div class="charts">
        <app-stats-chart
          caption="Average guesses per mode (fewer is better)"
          labelHeading="Mode"
          valueHeading="Average guesses"
          [bars]="averages()"
        />
        <app-stats-chart
          caption="Puzzles solved by number of guesses"
          labelHeading="Guesses"
          valueHeading="Puzzles solved"
          [bars]="distribution()"
        />
      </div>
    } @else {
      <p>The charts appear once a daily puzzle is solved.</p>
    }
  `,
  styles: `
    .charts {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
      gap: 1rem;
      align-items: start;
    }
  `,
})
export class DailyCharts {
  readonly results = input.required<readonly ResultRow[]>();

  protected readonly hasSolved = computed(() => this.results().some((row) => row.solved));

  protected readonly averages = computed<ChartBar[]>(() =>
    summarizeByMode(this.results()).map((s) => ({
      label: MODES[s.mode].title,
      value: s.averageGuesses,
    })),
  );

  protected readonly distribution = computed<ChartBar[]>(() =>
    guessDistribution(this.results()).map(({ label, count, percent }) => ({
      label,
      value: count,
      note: count > 0 ? `${percent}%` : undefined,
    })),
  );
}
