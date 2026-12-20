import { Component, computed, inject, input, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { DatasetService } from '../../data/dataset.service';
import { isModeKey, MODES } from '../../game/modes/mode';
import { AsyncState } from '../../shared/async-state/async-state';
import { EndlessBoard } from './endless-board';

/** Endless mode for one game mode: unlimited rounds that don't count for the daily streak. */
@Component({
  selector: 'app-endless',
  imports: [AsyncState, EndlessBoard, RouterLink],
  template: `
    @if (info(); as info) {
      <h1>{{ info.title }}: Endless</h1>
      <p class="lede">
        Play as many rounds as you like. Endless has its own streak for each mode and doesn't count
        for your daily streak; today's
        <a [routerLink]="['/play', info.key]">daily puzzle</a> does.
      </p>
      @if (!auth.isLoggedIn()) {
        <p>
          <a routerLink="/login" [queryParams]="{ returnUrl: '/endless/' + info.key }">Log in</a>
          to save your Endless stats and streak to your account. As a guest, the streak is kept on
          this device only.
        </p>
      }

      @if (info.ready) {
        <app-async-state
          [loading]="pool.isLoading()"
          [error]="
            pool.error() ? 'Could not load the ' + info.noun + 's. Check your connection.' : null
          "
          [empty]="empty()"
          [emptyText]="'There are no ' + info.noun + 's in the database yet.'"
          loadingText="Loading…"
          (retry)="pool.reload()"
        >
          @if (pool.hasValue()) {
            <app-endless-board
              [mode]="info.key"
              [pool]="pool.value()"
              [inputLabel]="'Guess the ' + info.noun"
            />
          }
        </app-async-state>
      } @else {
        <p>This mode isn't ready yet.</p>
      }
    } @else {
      <h1>Unknown mode</h1>
      <p>There's no "{{ mode() }}" mode. Pick one from the menu.</p>
    }
  `,
})
export class Endless {
  /** Bound from the `:mode` route parameter. */
  readonly mode = input.required<string>();

  protected readonly auth = inject(AuthService);
  private readonly dataset = inject(DatasetService);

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
