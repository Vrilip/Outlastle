import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export type ModeStatus = 'solved' | 'started' | 'new' | 'soon';

/** A home-page card for one mode: its name, a line about it, today's status, and Daily and Endless buttons. */
@Component({
  selector: 'li[app-mode-card]',
  imports: [RouterLink],
  template: `
    <h2>{{ title() }}</h2>
    <p class="mode-description">{{ description() }}</p>
    <p class="mode-status">
      <span aria-hidden="true">{{ icon[status()] }}</span>
      {{ statusText() }}
    </p>
    @if (status() !== 'soon') {
      <!-- The labels start with the visible word, so voice control still finds them. -->
      <div class="mode-actions">
        <a
          class="button-link"
          [routerLink]="['/play', mode()]"
          [attr.aria-label]="'Daily ' + title() + ' puzzle'"
          >Daily</a
        >
        <a
          class="button-link button-link--secondary"
          [routerLink]="['/endless', mode()]"
          [attr.aria-label]="'Endless ' + title()"
          >Endless</a
        >
      </div>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      padding: 1rem;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface);
    }
    :host(.mode-card--solved) {
      border-color: var(--correct);
    }
    h2 {
      margin: 0 0 0.25rem;
      font-size: 1.25rem;
    }
    .mode-description {
      margin: 0 0 0.75rem;
      color: var(--text-muted);
      flex: 1;
    }
    .mode-status {
      margin: 0;
      font-weight: 600;
    }
    :host(.mode-card--solved) .mode-status {
      color: var(--correct-text);
    }
    :host(.mode-card--soon) .mode-status {
      color: var(--text-muted);
    }
    .mode-actions {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.75rem;
    }
    .mode-actions a {
      flex: 1;
      text-align: center;
    }
  `,
  host: {
    '[class.mode-card--solved]': "status() === 'solved'",
    '[class.mode-card--soon]': "status() === 'soon'",
  },
})
export class ModeCard {
  readonly mode = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly status = input.required<ModeStatus>();
  /** e.g. "Solved in 4 guesses". */
  readonly statusText = input.required<string>();

  protected readonly icon: Record<ModeStatus, string> = {
    solved: '✓',
    started: '…',
    new: '○',
    soon: '—',
  };
}
