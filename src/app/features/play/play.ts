import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { displayDate, todaysPuzzle } from '../../core/puzzle-day';
import { DatasetService } from '../../data/dataset.service';
import { isModeKey, MODES } from '../../game/modes/mode';
import { AsyncState } from '../../shared/async-state/async-state';
import { GameBoard } from './game-board';

@Component({
  selector: 'app-play',
  imports: [AsyncState, GameBoard, RouterLink],
  template: `
    @if (info(); as info) {
      <h1>{{ info.title }}</h1>
      <p class="lede">
        Puzzle for {{ shownDate }}. Each guess shows how close it is to the answer.
      </p>

      @if (info.ready) {
        <app-async-state
          [loading]="pool.isLoading()"
          [error]="pool.error() ? 'Could not load today’s puzzle. Check your connection.' : null"
          [empty]="empty()"
          [emptyText]="'There are no ' + info.noun + 's in the database yet.'"
          loadingText="Loading today's puzzle…"
          (retry)="pool.reload()"
        >
          @if (pool.hasValue()) {
            <app-game-board
              [pool]="pool.value()"
              [date]="today.date"
              [day]="today.day"
              [inputLabel]="'Guess the ' + info.noun"
            />
          }
        </app-async-state>
      } @else {
        <p>
          This mode isn't ready yet. Try <a routerLink="/play/character">Character</a> or
          <a routerLink="/play/rig">Rig</a>.
        </p>
      }
    } @else {
      <h1>Unknown mode</h1>
      <p>There's no "{{ mode() }}" mode. Pick one from the menu.</p>
    }
  `,
})
export class Play {
  /** Bound from the `:mode` route parameter. */
  readonly mode = input.required<string>();

  private readonly dataset = inject(DatasetService);

  /** Fixed when the page opens; a puzzle doesn't change under a player mid-game. */
  protected readonly today = todaysPuzzle();
  protected readonly shownDate = displayDate(this.today.date);

  protected readonly info = computed(() => {
    const mode = this.mode();
    return isModeKey(mode) ? { key: mode, ...MODES[mode] } : null;
  });

  protected readonly pool = resource({
    params: () => {
      const info = this.info();
      return info?.ready ? info.key : undefined;
    },
    loader: ({ params }) => this.dataset.loadPool(params),
  });

  protected readonly empty = computed(
    () => this.pool.hasValue() && this.pool.value().items.length === 0,
  );
}
