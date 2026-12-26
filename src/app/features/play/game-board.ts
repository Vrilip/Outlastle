import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  resource,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { pickDaily } from '../../core/puzzle-day';
import { GuessStorageService } from '../../data/guess-storage.service';
import { ResultsService } from '../../data/results.service';
import { GameItem } from '../../game/attribute-types';
import { LoadedPool, MODES } from '../../game/modes/mode';
import { AsyncState } from '../../shared/async-state/async-state';
import { GuessInput } from '../../shared/guess-input/guess-input';
import { GuessRow } from '../../shared/guess-row/guess-row';
import { resultText } from '../../game/share';
import { ShareButton } from '../../shared/share-button/share-button';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Wrong guesses before the Show hint button appears. */
export const HINT_AFTER = 5;

/**
 * One day's puzzle for one mode: the guess box, the guess table, and the result.
 * Saves the win for logged-in users and blocks replaying a finished day.
 */
@Component({
  selector: 'app-game-board',
  imports: [AsyncState, GuessInput, GuessRow, RouterLink, ShareButton],
  templateUrl: './game-board.html',
  styleUrl: './game-board.scss',
})
export class GameBoard {
  readonly pool = input.required<LoadedPool>();
  /** Today's Skopje date, "YYYY-MM-DD". */
  readonly date = input.required<string>();
  /** Today's day number, for picking the answer. */
  readonly day = input.required<number>();
  readonly inputLabel = input.required<string>();

  private readonly auth = inject(AuthService);
  private readonly results = inject(ResultsService);
  private readonly storage = inject(GuessStorageService);
  private readonly hintText = viewChild<ElementRef<HTMLElement>>('hintText');
  private readonly resultHeading = viewChild<ElementRef<HTMLElement>>('resultHeading');

  /** The logged-in player's id, or undefined for a guest. Guesses are kept per account. */
  private readonly userId = computed(() => this.auth.user()?.id);

  protected readonly answer = computed(() =>
    pickDaily(this.pool().items, this.pool().seed, this.day()),
  );

  /** Whether the hint was opened today, on this device. Survives a refresh. */
  protected readonly hintShown = linkedSignal(() =>
    this.storage.isHintShown(this.pool().key, this.date(), this.userId()),
  );

  /** While unsolved, every guess so far is a wrong one. */
  protected readonly guessesToHint = computed(() =>
    Math.max(0, HINT_AFTER - this.guessIds().length),
  );

  /** Set when the player opens the hint, so focus can move to it. */
  private readonly justShowedHint = signal(false);

  protected readonly hint = computed(() => {
    const answer = this.answer();
    return answer ? this.pool().hint(answer.id) : null;
  });

  protected readonly shareText = computed(() =>
    resultText(
      MODES[this.pool().key].title,
      this.date(),
      [...this.rows()].reverse().map((r) => r.tiles),
      this.hintShown(),
    ),
  );

  /** Ids guessed so far, oldest first. Restored from localStorage, so a refresh keeps the board. */
  protected readonly guessIds = linkedSignal(() =>
    this.storage.load(this.pool().key, this.date(), this.userId()),
  );

  protected readonly solved = computed(() => {
    const answer = this.answer();
    return answer !== undefined && this.guessIds().includes(answer.id);
  });

  /** Newest guess first, like the other -dle games. */
  protected readonly rows = computed(() => {
    const answer = this.answer();
    if (!answer) return [];
    const names = new Map(this.pool().items.map((item) => [item.id, item.name]));
    return [...this.guessIds()].reverse().map((id) => ({
      id,
      name: names.get(id) ?? id,
      tiles: this.pool().evaluate(id, answer.id),
      correct: id === answer.id,
    }));
  });

  /** Items not guessed yet: the autocomplete only offers these. */
  protected readonly remaining = computed(() => {
    const guessed = new Set(this.guessIds());
    return this.pool().items.filter((item) => !guessed.has(item.id));
  });

  /** Screen-reader summary of the newest guess, read out by a live region. */
  protected readonly lastGuessSummary = computed(() => {
    const row = this.rows()[0];
    if (!row) return '';
    if (row.correct) return `${row.name} is correct!`;
    const count = (state: string) => row.tiles.filter((t) => t.verdict.state === state).length;
    return `${row.name}: ${count('correct')} correct, ${count('partial')} partial, ${count('wrong')} wrong.`;
  });

  /** The logged-in user's saved result for today (null if none). Idle for guests. */
  protected readonly saved = resource({
    params: () => {
      const user = this.auth.user();
      return user ? { userId: user.id, mode: this.pool().key, date: this.date() } : undefined;
    },
    loader: ({ params }) => this.results.find(params.userId, params.mode, params.date),
  });

  /** Solved today on another device (or after clearing storage): no replay. */
  protected readonly solvedElsewhere = computed(
    () => !this.solved() && this.saved.hasValue() && this.saved.value() !== null,
  );

  protected readonly saveState = linkedSignal<SaveState>(() => {
    this.pool();
    this.userId();
    return 'idle';
  });
  protected readonly saveError = signal('');
  protected readonly isLoggedIn = this.auth.isLoggedIn;

  /** Set when this visit's guess solves the puzzle, so focus can move to the result. */
  private readonly justSolved = signal(false);

  constructor() {
    // Save a win once we know it isn't saved yet. This also saves a puzzle
    // solved as a guest, as soon as the player logs in.
    effect(() => {
      const user = this.auth.user();
      const alreadySaved = this.saved.hasValue() && this.saved.value() !== null;
      if (!this.solved() || !user || this.saved.status() !== 'resolved' || alreadySaved) return;
      if (this.saveState() !== 'idle') return;
      untracked(() => void this.save(user.id));
    });

    // Remember the win on this device, so the home page can show it.
    effect(() => {
      if (this.solved()) this.storage.markSolved(this.pool().key, this.date(), this.userId());
    });

    // The guess box disappears on a win, so move focus to the result instead of losing it.
    effect(() => {
      const heading = this.resultHeading();
      if (heading && this.justSolved()) heading.nativeElement.focus();
    });

    // The button disappears when clicked, so move focus to the hint instead of losing it.
    effect(() => {
      const hint = this.hintText();
      if (hint && this.justShowedHint()) hint.nativeElement.focus();
    });
  }

  protected pick(item: GameItem): void {
    if (this.solved() || this.solvedElsewhere()) return;
    this.guessIds.update((ids) => [...ids, item.id]);
    this.storage.save(this.pool().key, this.date(), this.guessIds(), this.userId());
    if (this.solved()) this.justSolved.set(true);
  }

  protected showHint(): void {
    this.storage.markHintShown(this.pool().key, this.date(), this.userId());
    this.hintShown.set(true);
    this.justShowedHint.set(true);
  }

  protected retrySave(): void {
    this.saveState.set('idle');
  }

  private async save(userId: string): Promise<void> {
    this.saveState.set('saving');
    try {
      await this.results.saveWin(userId, this.pool().key, this.date(), this.guessIds().length);
      this.saveState.set('saved');
      // The streak trigger has just updated the profile.
      void this.auth.refreshProfile();
    } catch (e) {
      this.saveError.set(e instanceof Error ? e.message : 'Could not save your result.');
      this.saveState.set('error');
    }
  }
}
