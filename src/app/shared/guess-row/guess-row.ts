import { Component, input } from '@angular/core';
import { TileView } from '../../game/attribute-types';
import { AttributeTile } from '../attribute-tile/attribute-tile';

/** One table row: the guessed item's name, then one tile per attribute, revealed left to right. */
@Component({
  selector: 'tr[app-guess-row]',
  imports: [AttributeTile],
  template: `
    <th scope="row" class="guess-name" [class.guess-name--correct]="correct()">
      {{ name() }}
      @if (correct()) {
        <span class="sr-only">(correct answer)</span>
      }
    </th>
    @for (tile of tiles(); track tile.label; let i = $index) {
      <td app-attribute-tile [tile]="tile" [style.animation-delay.ms]="i * 150"></td>
    }
  `,
  styles: `
    .guess-name {
      text-align: left;
      padding: 0.5rem;
      font-weight: 600;
    }
    .guess-name--correct {
      color: var(--correct-text);
    }
  `,
})
export class GuessRow {
  readonly name = input.required<string>();
  readonly tiles = input.required<readonly TileView[]>();
  readonly correct = input(false);
}
