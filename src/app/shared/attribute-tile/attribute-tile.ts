import { Component, computed, input } from '@angular/core';
import { TileView } from '../../game/attribute-types';

const STATE_TEXT = { correct: 'Correct', partial: 'Partial', wrong: 'Wrong' } as const;
const STATE_ICON = { correct: '✓', partial: '~', wrong: '✗' } as const;
const ARROW_TEXT = { up: 'Higher', down: 'Lower' } as const;
const ARROW_ICON = { up: '↑', down: '↓' } as const;

/**
 * One cell of a guess row. Shows the value plus an icon and a text label
 * for the verdict, so it never relies on colour alone.
 */
@Component({
  selector: 'td[app-attribute-tile]',
  template: `
    <span class="tile-value">{{ tile().text }}</span>
    <span class="tile-verdict">
      <span aria-hidden="true">{{ icon() }}</span>
      {{ stateText() }}
      @if (tile().verdict.state === 'wrong' && tile().verdict.arrow; as arrow) {
        <span class="tile-arrow"
          ><span aria-hidden="true">{{ arrowIcon[arrow] }}</span> {{ arrowText[arrow] }}</span
        >
      }
    </span>
  `,
  styleUrl: './attribute-tile.scss',
  host: {
    class: 'tile',
    '[class.tile--correct]': "tile().verdict.state === 'correct'",
    '[class.tile--partial]': "tile().verdict.state === 'partial'",
    '[class.tile--wrong]': "tile().verdict.state === 'wrong'",
    '[attr.data-label]': 'tile().label',
  },
})
export class AttributeTile {
  readonly tile = input.required<TileView>();

  protected readonly icon = computed(() => STATE_ICON[this.tile().verdict.state]);
  protected readonly stateText = computed(() => STATE_TEXT[this.tile().verdict.state]);
  protected readonly arrowIcon = ARROW_ICON;
  protected readonly arrowText = ARROW_TEXT;
}
