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
    /* The guessed name, in a box the same size as the tiles next to it. */
    .guess-name {
      height: 5rem;
      padding: 0.5rem;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius);
      background: var(--surface-raised);
      text-align: center;
      vertical-align: middle;
      font-size: 0.85rem;
      font-weight: 600;
      line-height: 1.25;
      overflow-wrap: break-word;
    }
    .guess-name--correct {
      border-color: var(--correct);
      color: var(--correct-text);
    }
  `,
})
export class GuessRow {
  readonly name = input.required<string>();
  readonly tiles = input.required<readonly TileView[]>();
  readonly correct = input(false);
}
