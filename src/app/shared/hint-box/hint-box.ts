import {
  Component,
  computed,
  effect,
  ElementRef,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { LoadedPool } from '../../game/modes/mode';

/** Wrong guesses before the Show hint button appears. */
export const HINT_AFTER = 5;

/**
 * The hint under the guess box: how many wrong guesses are left, then a button, then
 * the hint itself. Used by the daily and the Endless board; anything put inside
 * (Endless's Give up button) shows below it.
 */
@Component({
  selector: 'app-hint-box',
  template: `
    <div class="hint">
      @if (shown() && hint(); as h) {
        <p #hintText tabindex="-1">
          <strong>Hint:</strong> the answer's {{ h.label }} is {{ h.text }}.
        </p>
      } @else if (guessesLeft() === 0) {
        <button type="button" class="link-button" (click)="show()">Show hint</button>
      } @else {
        <p class="hint-later">
          A hint unlocks after {{ guessesLeft() }} more wrong
          {{ guessesLeft() === 1 ? 'guess' : 'guesses' }}.
        </p>
      }
      <ng-content />
    </div>
  `,
  styleUrl: './hint-box.scss',
})
export class HintBox {
  readonly pool = input.required<LoadedPool>();
  /** The answer's id, or undefined if the pool has none. */
  readonly answerId = input.required<string | undefined>();
  readonly wrongGuesses = input.required<number>();
  /** Whether the hint is open. */
  readonly shown = model.required<boolean>();

  private readonly hintText = viewChild<ElementRef<HTMLElement>>('hintText');
  /** Set when the player opens the hint, so focus doesn't move to one restored after a refresh. */
  private readonly justOpened = signal(false);

  protected readonly guessesLeft = computed(() => Math.max(0, HINT_AFTER - this.wrongGuesses()));

  protected readonly hint = computed(() => {
    const answerId = this.answerId();
    return answerId === undefined ? null : this.pool().hint(answerId);
  });

  constructor() {
    // The button disappears when clicked, so move focus to the hint instead of losing it.
    effect(() => {
      const text = this.hintText();
      if (text && this.justOpened()) text.nativeElement.focus();
    });
  }

  protected show(): void {
    this.justOpened.set(true);
    this.shown.set(true);
  }
}
