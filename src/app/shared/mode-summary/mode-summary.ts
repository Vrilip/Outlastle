import { Component, computed, input } from '@angular/core';
import { MODES } from '../../game/modes/mode';
import { ResultRow, summarizeByMode } from '../../game/stats';

/** Solved count, average and best guesses for each mode, from a list of results. */
@Component({
  selector: 'app-mode-summary',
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
            <th scope="col">Solved</th>
            <th scope="col">Average guesses</th>
            <th scope="col">Best</th>
          </tr>
        </thead>
        <tbody>
          @for (row of summary(); track row.mode) {
            <tr>
              <th scope="row">{{ row.title }}</th>
              <td>{{ row.solved }}</td>
              <td>{{ row.averageGuesses ?? '—' }}</td>
              <td>{{ row.bestGuesses ?? '—' }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class ModeSummary {
  readonly results = input.required<readonly ResultRow[]>();
  readonly caption = input('Results by mode');

  protected readonly summary = computed(() =>
    summarizeByMode(this.results()).map((s) => ({ ...s, title: MODES[s.mode].title })),
  );
}
