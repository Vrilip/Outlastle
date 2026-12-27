import { Component, computed, DestroyRef, DOCUMENT, effect, inject, signal } from '@angular/core';
import { displayDate, PUZZLE_TIME_ZONE, todaysPuzzle } from '../../core/puzzle-day';

const FX_KEY = 'outlastle_fx';

const clockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: PUZZLE_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/**
 * Time left until midnight in Skopje, as "HH:MM:SS". It counts from Skopje's wall clock,
 * so on the two days a year the clocks change it is an hour off for that day.
 */
export function timeToReset(now: Date): string {
  const [h, m, s] = clockFormat.format(now).split(':').map(Number);
  const left = 86_400 - (h * 3600 + m * 60 + s);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
}

/** The thin terminal bar above the navigation: today's puzzle date, the reset countdown and the FX switch. */
@Component({
  selector: 'app-status-bar',
  template: `
    <div class="status-inner">
      <p class="status-left">
        <span class="status-dot" aria-hidden="true"></span>
        <span>Sinyala terminal</span>
        <span class="status-sep" aria-hidden="true">|</span>
        <span>Puzzle {{ date() }}</span>
      </p>
      <div class="status-right">
        <!-- Not a live region: a screen reader shouldn't hear it every second. -->
        <p class="status-reset">
          Next puzzle in <strong>{{ countdown() }}</strong>
        </p>
        <button type="button" class="fx-toggle" [attr.aria-pressed]="fx()" (click)="toggleFx()">
          Screen effects<span aria-hidden="true">: {{ fx() ? 'on' : 'off' }}</span>
        </button>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
      border-bottom: 1px solid var(--border);
      background: rgb(13 18 15 / 90%);
      font-family: var(--font-term);
      font-size: 0.8rem;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--text-muted);
    }
    .status-inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.25rem 1rem;
      max-width: 72rem;
      margin: 0 auto;
      padding: 0.35rem 1rem;
    }
    p {
      margin: 0;
    }
    .status-left,
    .status-right {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 0.75rem;
    }
    .status-dot {
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 50%;
      background: #6d9c7e;
      box-shadow: 0 0 8px #6d9c7e;
    }
    .status-sep {
      color: var(--border);
    }
    strong {
      color: var(--text-bright);
      font-weight: 400;
      font-variant-numeric: tabular-nums;
    }
    .fx-toggle {
      padding: 0.15rem 0.5rem;
      font-size: 0.75rem;
      background: var(--surface-raised);
      border-color: var(--border-strong);
      color: var(--text-bright);
    }
    .fx-toggle:hover:not(:disabled) {
      background: rgb(var(--glow) / 16%);
      color: var(--text);
      box-shadow: none;
    }
  `,
})
export class StatusBar {
  private readonly document = inject(DOCUMENT);

  /** Ticks every second, so the date moves on at midnight along with the countdown. */
  private readonly now = signal(new Date());
  protected readonly date = computed(() => displayDate(todaysPuzzle(this.now()).date));
  protected readonly countdown = computed(() => timeToReset(this.now()));
  protected readonly fx = signal(this.readFx());

  constructor() {
    const timer = setInterval(() => this.now.set(new Date()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));

    effect(() => this.document.body.classList.toggle('fx-off', !this.fx()));
  }

  protected toggleFx(): void {
    this.fx.update((on) => !on);
    try {
      localStorage.setItem(FX_KEY, this.fx() ? 'on' : 'off');
    } catch {
      // Storage can be blocked (private mode); the switch still works for this visit.
    }
  }

  private readFx(): boolean {
    try {
      return localStorage.getItem(FX_KEY) !== 'off';
    } catch {
      return true;
    }
  }
}
