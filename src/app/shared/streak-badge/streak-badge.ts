import { Component, computed, input } from '@angular/core';

/** One streak inside a <dl>: the label, then the number of days. */
@Component({
  selector: 'div[app-streak-badge]',
  template: `
    <dt>{{ label() }}</dt>
    <dd>
      <span class="streak-value">{{ days() }}</span><span class="streak-unit"> {{ unit() }}</span>
    </dd>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column-reverse;
      min-width: 9rem;
      padding: 0.75rem 1rem;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface-sunken);
    }
    dt {
      color: var(--text-muted);
      font-family: var(--font-term);
      font-size: 0.8rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    dd {
      margin: 0;
    }
    .streak-value {
      font-family: var(--font-display);
      font-size: 2.2rem;
      font-weight: 600;
      color: var(--text);
    }
  `,
})
export class StreakBadge {
  readonly label = input.required<string>();
  readonly days = input.required<number>();

  protected readonly unit = computed(() => (this.days() === 1 ? 'day' : 'days'));
}
