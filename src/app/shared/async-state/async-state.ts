import { Component, input, output } from '@angular/core';

/**
 * Wraps anything that loads data and shows the right state:
 * loading → error (with a retry button) → empty → the projected content.
 */
@Component({
  selector: 'app-async-state',
  template: `
    @if (loading()) {
      <p class="async-loading" role="status">
        <span class="spinner" aria-hidden="true"></span>
        {{ loadingText() }}
      </p>
    } @else if (error()) {
      <div class="async-error" role="alert">
        <p>{{ error() }}</p>
        <button type="button" (click)="retry.emit()">Try again</button>
      </div>
    } @else if (empty()) {
      <p class="async-empty">{{ emptyText() }}</p>
    } @else {
      <ng-content />
    }
  `,
  styleUrl: './async-state.scss',
  host: { '[attr.aria-busy]': 'loading()' },
})
export class AsyncState {
  readonly loading = input(false);
  /** An error message to show, or null when there is no error. */
  readonly error = input<string | null>(null);
  readonly empty = input(false);
  readonly loadingText = input('Loading…');
  readonly emptyText = input('Nothing here yet.');
  readonly retry = output<void>();
}
