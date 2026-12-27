import { Component, computed, input } from '@angular/core';
import { LoadedPool } from '../../game/modes/mode';
import { GuessRow } from '../guess-row/guess-row';

/**
 * The guesses so far as a table, newest first, with one tile per attribute.
 * Used by the daily and the Endless board. A live region reads out each new guess.
 */
@Component({
  selector: 'app-guess-table',
  imports: [GuessRow],
  template: `
    <p class="sr-only" role="status">{{ lastGuessSummary() }}</p>

    @if (rows().length) {
      <div class="table-scroll" role="region" [attr.aria-label]="caption()" tabindex="0">
        <table class="guesses">
          <caption class="sr-only">
            {{
              caption()
            }}, newest first
          </caption>
          <thead>
            <tr>
              <th scope="col">{{ pool().nameLabel }}</th>
              @for (label of pool().labels; track label) {
                <th scope="col">{{ label }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.id) {
              <tr app-guess-row [name]="row.name" [tiles]="row.tiles" [correct]="row.correct"></tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styleUrl: './guess-table.scss',
})
export class GuessTable {
  readonly pool = input.required<LoadedPool>();
  /** The answer's id, or undefined if the pool has none. */
  readonly answerId = input.required<string | undefined>();
  /** Ids guessed so far, oldest first. */
  readonly guessIds = input.required<readonly string[]>();
  readonly caption = input('Your guesses');

  protected readonly rows = computed(() => {
    const answerId = this.answerId();
    if (answerId === undefined) return [];
    const names = new Map(this.pool().items.map((item) => [item.id, item.name]));
    return [...this.guessIds()].reverse().map((id) => ({
      id,
      name: names.get(id) ?? id,
      tiles: this.pool().evaluate(id, answerId),
      correct: id === answerId,
    }));
  });

  protected readonly lastGuessSummary = computed(() => {
    const row = this.rows()[0];
    if (!row) return '';
    if (row.correct) return `${row.name} is correct!`;
    const count = (state: string) => row.tiles.filter((t) => t.verdict.state === state).length;
    return `${row.name}: ${count('correct')} correct, ${count('partial')} partial, ${count('wrong')} wrong.`;
  });
}
