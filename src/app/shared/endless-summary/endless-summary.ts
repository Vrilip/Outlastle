import { Component, computed, input } from '@angular/core';
import { EndlessStatRow, summarizeEndless } from '../../game/endless';
import { MODES } from '../../game/modes/mode';

/** Endless rounds solved, average guesses and best streak for each mode. */
@Component({
  selector: 'app-endless-summary',
  template: `
    <div class="table-scroll" role="region" [attr.aria-label]="caption()" tabindex="0">
      <table class="data-table">
        <caption class="sr-only">
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">Mode</th>
            <th scope="col">Rounds solved</th>
            <th scope="col">Average guesses</th>
            <th scope="col">Best streak</th>
          </tr>
        </thead>
        <tbody>
          @for (row of summary(); track row.mode) {
            <tr>
              <th scope="row">{{ row.title }}</th>
              <td>{{ row.solved }}</td>
              <td>{{ row.averageGuesses ?? '—' }}</td>
              <td>{{ row.bestStreak }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class EndlessSummary {
  readonly rows = input.required<readonly EndlessStatRow[]>();
  readonly caption = input('Endless results by mode');

  protected readonly summary = computed(() =>
    summarizeEndless(this.rows()).map((s) => ({ ...s, title: MODES[s.mode].title })),
  );
}
