import { Component, computed, input, output, signal } from '@angular/core';
import { GameItem } from '../../game/attribute-types';

const MAX_SUGGESTIONS = 8;
let nextId = 0;

/**
 * Text box with live autocomplete over the pool (ARIA 1.2 combobox pattern).
 * Keyboard: type to filter, ↑/↓ to move, Enter to guess, Esc to close.
 */
@Component({
  selector: 'app-guess-input',
  template: `
    <label [for]="inputId">{{ label() }}</label>
    <div class="combo">
      <input
        [id]="inputId"
        type="text"
        role="combobox"
        autocomplete="off"
        spellcheck="false"
        aria-autocomplete="list"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="listId"
        [attr.aria-activedescendant]="open() ? optionId(active()) : null"
        [value]="query()"
        [disabled]="disabled()"
        (input)="onInput($event)"
        (keydown)="onKeydown($event)"
        (blur)="dismissed.set(true)"
      />
      <button
        type="button"
        [disabled]="disabled() || matches().length === 0"
        (click)="choose(active())"
      >
        Guess
      </button>
      <ul [id]="listId" role="listbox" [attr.aria-label]="label()" [hidden]="!open()">
        @for (option of matches(); track option.id; let i = $index) {
          <li
            role="option"
            [id]="optionId(i)"
            [attr.aria-selected]="i === active()"
            [class.active]="i === active()"
            (mousedown)="$event.preventDefault()"
            (click)="choose(i)"
          >
            {{ option.name }}
          </li>
        }
      </ul>
    </div>
    <p class="sr-only" role="status">{{ statusText() }}</p>
  `,
  styleUrl: './guess-input.scss',
})
export class GuessInput {
  readonly label = input.required<string>();
  /** Items that can still be guessed. */
  readonly options = input.required<readonly GameItem[]>();
  readonly disabled = input(false);
  readonly picked = output<GameItem>();

  protected readonly inputId = `guess-input-${nextId}`;
  protected readonly listId = `guess-list-${nextId++}`;
  protected readonly query = signal('');
  protected readonly active = signal(0);
  /** Closed with Esc or by leaving the field; typing opens it again. */
  protected readonly dismissed = signal(false);

  protected readonly matches = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return [];
    return this.options()
      .filter((o) => o.name.toLowerCase().includes(q))
      .sort(
        (a, b) =>
          Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)),
      )
      .slice(0, MAX_SUGGESTIONS);
  });

  protected readonly open = computed(() => !this.dismissed() && this.matches().length > 0);

  protected readonly statusText = computed(() => {
    if (!this.query().trim() || this.dismissed()) return '';
    const n = this.matches().length;
    return n === 0
      ? 'No matches'
      : `${n} suggestion${n === 1 ? '' : 's'}. Use the arrow keys to choose.`;
  });

  protected optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(0);
    this.dismissed.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.matches().length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.dismissed.set(false);
        if (count) this.active.update((i) => (i + 1) % count);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (count) this.active.update((i) => (i - 1 + count) % count);
        break;
      case 'Enter':
        event.preventDefault();
        this.choose(this.active());
        break;
      case 'Escape':
        this.dismissed.set(true);
        break;
    }
  }

  protected choose(index: number): void {
    const option = this.matches()[index];
    if (!option || this.disabled()) return;
    this.picked.emit(option);
    this.query.set('');
    this.active.set(0);
  }
}
