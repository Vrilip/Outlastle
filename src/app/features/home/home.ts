import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { displayDate, todaysPuzzle } from '../../core/puzzle-day';
import { DailySyncService } from '../../data/daily-sync.service';
import { GuessStorageService } from '../../data/guess-storage.service';
import { ResultsService } from '../../data/results.service';
import { MODE_KEYS, ModeKey, MODES } from '../../game/modes/mode';
import { plural, shownStreak } from '../../game/stats';
import { ModeCard, ModeStatus } from '../../shared/mode-card/mode-card';
import { StreakBadge } from '../../shared/streak-badge/streak-badge';

/** Today's four puzzles, each with whether the player has solved it yet. */
@Component({
  selector: 'app-home',
  imports: [ModeCard, RouterLink, StreakBadge],
  template: `
    <div class="hero">
      <p class="kicker">Murkoff Corporation // Project Lathe</p>
      <h1>Outlastle</h1>
    </div>
    <p class="lede">
      A daily guessing game for The Outlast Games. Four new puzzles every day at midnight, Skopje
      time. Today's puzzles are for {{ shownDate }}.
    </p>

    @if (auth.isLoggedIn()) {
      @if (loadFailed()) {
        <div class="home-error" role="alert">
          <p class="form-error">
            Couldn't load your streak or today's results. Check your connection.
          </p>
          <button type="button" (click)="retry()">Try again</button>
        </div>
      }
      @if (auth.profile()) {
        <dl class="home-streak">
          <div app-streak-badge label="Current streak" [days]="streak()"></div>
        </dl>
      }
    } @else {
      <p>
        <a routerLink="/login">Log in</a> or <a routerLink="/register">register</a> to save your
        results and keep a streak.
      </p>
    }

    <ul class="mode-cards">
      @for (card of cards(); track card.mode) {
        <li
          app-mode-card
          [mode]="card.mode"
          [title]="card.title"
          [status]="card.status"
          [statusText]="card.statusText"
        ></li>
      }
    </ul>
  `,
  styles: `
    .hero {
      text-align: center;
      margin-bottom: 1rem;
    }
    .hero h1 {
      margin: 0;
      font-size: clamp(2.5rem, 9vw, 4rem);
      font-weight: 700;
      letter-spacing: 0.14em;
    }
    .lede {
      max-width: 44rem;
      margin: 0 auto 1.5rem;
      text-align: center;
    }
    .home-error {
      margin: 0 0 1.5rem;
      text-align: center;
    }
    .home-streak {
      display: flex;
      justify-content: center;
      margin: 0 0 1.5rem;
    }
    .mode-cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
      gap: 1rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
  `,
})
export class Home {
  protected readonly auth = inject(AuthService);
  private readonly results = inject(ResultsService);
  private readonly dailySync = inject(DailySyncService);
  private readonly storage = inject(GuessStorageService);

  protected readonly today = todaysPuzzle();
  protected readonly shownDate = displayDate(this.today.date);

  /** Today's saved results, once any win still on this device is saved. Idle for guests. */
  private readonly savedToday = resource({
    params: () => this.auth.user()?.id,
    loader: async ({ params }) => {
      await this.dailySync.sync(params);
      return this.results.list(params, this.today.date);
    },
  });

  protected readonly loadFailed = computed(
    () => this.auth.profileError() || this.savedToday.error() !== undefined,
  );

  protected retry(): void {
    if (this.auth.profileError()) void this.auth.refreshProfile();
    if (this.savedToday.error()) this.savedToday.reload();
  }

  protected readonly streak = computed(() => {
    const p = this.auth.profile();
    return p ? shownStreak(p.current_streak, p.last_solved_date, this.today.date) : 0;
  });

  protected readonly cards = computed(() => {
    const saved = this.savedToday.hasValue() ? this.savedToday.value() : [];
    return MODE_KEYS.map((mode) => {
      const base = { mode, title: MODES[mode].title };
      return { ...base, ...this.status(mode, saved.find((r) => r.mode === mode)?.guesses) };
    });
  });

  /** A saved result wins; otherwise this device's guesses (a guest, or not saved yet). */
  private status(
    mode: ModeKey,
    savedGuesses: number | undefined,
  ): { status: ModeStatus; statusText: string } {
    if (!MODES[mode].ready) return { status: 'soon', statusText: 'Coming soon' };
    const date = this.today.date;
    const userId = this.auth.user()?.id;
    const guesses = savedGuesses ?? this.storage.load(mode, date, userId).length;
    if (savedGuesses !== undefined || this.storage.isSolved(mode, date, userId)) {
      return { status: 'solved', statusText: `Solved in ${plural(guesses, 'guess', 'guesses')}` };
    }
    if (guesses > 0)
      return {
        status: 'started',
        statusText: `In progress: ${plural(guesses, 'guess', 'guesses')}`,
      };
    // It may have been solved on another device, so don't say "not played" before we know.
    if (this.savedToday.isLoading()) return { status: 'new', statusText: 'Checking…' };
    return { status: 'new', statusText: 'Not played yet' };
  }
}
