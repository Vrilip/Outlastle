import { Component, computed, input } from '@angular/core';
import { displayDate, todaysPuzzle } from '../../core/puzzle-day';
import { activityCalendar } from '../../game/activity';
import { plural, ResultRow } from '../../game/stats';

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * A GitHub-style activity calendar of daily puzzles: one square per day for the past year,
 * greener for each board solved that day, gold when a board was solved on the first guess.
 * It is a real table, and every square has its day written out for screen readers.
 */
@Component({
  selector: 'app-activity-calendar',
  template: `
    <div
      class="cal-scroll"
      role="region"
      aria-label="Daily activity over the past year"
      tabindex="0"
    >
      <table class="cal">
        <caption class="sr-only">
          Daily boards solved each day over the past year. Rows are weekdays, columns are weeks.
        </caption>
        <thead>
          <tr>
            <th scope="col" class="corner"><span class="sr-only">Weekday</span></th>
            @for (week of cal().weeks; track week.start) {
              <th scope="col" class="month">
                <span class="month-label" aria-hidden="true">{{ week.month }}</span>
                <span class="sr-only">Week of {{ shownDate(week.start) }}</span>
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (weekday of weekdays; track weekday; let i = $index) {
            <tr>
              <th scope="row" class="weekday">
                <span [class.sr-only]="i % 2 === 1 || i === 6">{{ weekday.slice(0, 3) }}</span>
              </th>
              @for (week of cal().weeks; track week.start) {
                @if (week.days[i]; as day) {
                  <td
                    [class]="'day level-' + day.level"
                    [class.gold]="day.gold"
                    [title]="day.label"
                  >
                    <span class="sr-only">{{ day.label }}</span>
                  </td>
                } @else {
                  <td class="day future"></td>
                }
              }
            </tr>
          }
        </tbody>
      </table>
    </div>

    <div class="cal-footer">
      <p class="cal-summary">{{ summary() }}</p>
      <!-- The legend only explains the colours; every square already says its day in words. -->
      <div class="legend" aria-hidden="true">
        <span>Less</span>
        <span class="swatch level-0"></span>
        <span class="swatch level-1"></span>
        <span class="swatch level-2"></span>
        <span class="swatch level-3"></span>
        <span class="swatch level-4"></span>
        <span>More</span>
        <span class="swatch gold"></span>
        <span>First try</span>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      --cell: 0.8rem;
      --gap: 3px;
    }
    .cal-scroll {
      overflow-x: auto;
      padding: 0.75rem;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface-sunken);
    }
    .cal {
      border-collapse: separate;
      border-spacing: var(--gap);
      table-layout: fixed;
    }
    th {
      padding: 0;
      font-family: var(--font-term);
      font-size: 0.7rem;
      font-weight: 400;
      letter-spacing: 0.06em;
      color: var(--text-muted);
      text-align: left;
    }
    .month {
      width: var(--cell);
      height: 1rem;
      position: relative;
    }
    /* A month name is wider than one column, so it spills over the next ones. */
    .month-label {
      position: absolute;
      left: 0;
      bottom: 0;
      white-space: nowrap;
    }
    .weekday {
      padding-right: 0.4rem;
      line-height: var(--cell);
    }
    .day {
      width: var(--cell);
      height: var(--cell);
      padding: 0;
      border-radius: 2px;
    }
    .future {
      background: transparent;
    }
    .level-0 {
      background: #18201b;
      box-shadow: inset 0 0 0 1px #2b3630;
    }
    .level-1 {
      background: #1f5534;
    }
    .level-2 {
      background: #2d7a49;
    }
    .level-3 {
      background: #43a262;
    }
    .level-4 {
      background: #74d293;
    }
    .gold {
      background: #e0b340;
      box-shadow: 0 0 6px rgb(224 179 64 / 60%);
    }
    .cal-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem 1rem;
      margin-top: 0.5rem;
      font-size: 0.85rem;
    }
    .cal-summary {
      margin: 0;
      color: var(--text-muted);
    }
    .legend {
      display: flex;
      align-items: center;
      gap: 3px;
      font-family: var(--font-term);
      font-size: 0.75rem;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }
    .legend span:not(.swatch) {
      margin: 0 0.3rem;
    }
    .swatch {
      display: inline-block;
      width: var(--cell);
      height: var(--cell);
      border-radius: 2px;
    }
    @media (forced-colors: active) {
      .day:not(.future),
      .swatch {
        forced-color-adjust: none;
      }
    }
  `,
})
export class ActivityCalendar {
  readonly results = input.required<readonly ResultRow[]>();

  protected readonly weekdays = WEEKDAYS;
  protected readonly shownDate = displayDate;
  private readonly today = todaysPuzzle().date;

  protected readonly cal = computed(() => activityCalendar(this.results(), this.today));

  protected readonly summary = computed(() => {
    const { boardsSolved, activeDays, goldDays } = this.cal();
    if (boardsSolved === 0) return 'No daily boards solved in the past year yet.';
    return (
      `${plural(boardsSolved, 'board', 'boards')} solved on ${plural(activeDays, 'day', 'days')} ` +
      `in the past year, ${plural(goldDays, 'gold day', 'gold days')} with a first-try solve.`
    );
  });
}
