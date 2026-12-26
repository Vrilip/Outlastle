import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { EndlessStorageService } from '../../data/endless-storage.service';
import { EndlessSyncService } from '../../data/endless-sync.service';
import { GameItem } from '../../game/attribute-types';
import {
  afterGiveUp,
  afterGuess,
  EndlessRound,
  EndlessStatRow,
  EndlessStreak,
  randomAnswer,
  resumeStreak,
  streakFromRow,
} from '../../game/endless';
import { LoadedPool, ModeKey } from '../../game/modes/mode';
import { GuessInput } from '../../shared/guess-input/guess-input';
import { GuessRow } from '../../shared/guess-row/guess-row';
import { HINT_AFTER } from '../play/game-board';

/**
 * Endless rounds for one mode: a random answer each round, with guesses kept in memory.
 * A logged-in player's finished rounds go to `endless_stats` (solved count, guesses,
 * streak); a guest's streak stays in localStorage. Endless never touches the daily
 * results or the daily streak.
 */
@Component({
  selector: 'app-endless-board',
  imports: [GuessInput, GuessRow],
  templateUrl: './endless-board.html',
  styleUrl: '../play/game-board.scss',
})
export class EndlessBoard {
  readonly pool = input.required<LoadedPool>();
  readonly mode = input.required<ModeKey>();
  readonly inputLabel = input.required<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly resultHeading = viewChild<ElementRef<HTMLElement>>('resultHeading');
  private readonly hintText = viewChild<ElementRef<HTMLElement>>('hintText');
  private readonly endlessStorage = inject(EndlessStorageService);
  private readonly endlessSync = inject(EndlessSyncService);
  private readonly auth = inject(AuthService);

  /** The logged-in player's id, or undefined for a guest. */
  private readonly userId = computed(() => this.auth.user()?.id);

  /**
   * A logged-in player's saved Endless row for this mode. Rounds that
   * couldn't be sent before go first. So does a round left open last visit (on
   * this device), as given up, like a guest's.
   */
  protected readonly saved = resource({
    params: () => {
      const userId = this.userId();
      return userId ? { userId, mode: this.mode() } : undefined;
    },
    loader: async ({ params }): Promise<EndlessStatRow | null> => {
      const { userId, mode } = params;
      const local = this.endlessStorage.load(mode, userId);
      if (!local.open) return this.endlessSync.sync(userId, mode);
      const row = this.endlessSync.sync(userId, mode, { guesses: 0, solved: false });
      // Now kept as an unsent round, so it can't be lost even if this fails.
      this.endlessStorage.save(mode, resumeStreak(local), userId);
      return row;
    },
  });

  /** Not in the middle of a round: loading would record the open round as given up. */
  protected readonly canReloadStreak = computed(
    () => this.guessIds().length === 0 || this.solved() || this.gaveUp(),
  );

  /** Shown when a finished round couldn't be saved to the player's stats. */
  protected readonly saveError = signal<string | null>(null);

  /** This round's answer. Loading a pool starts the first round. */
  protected readonly answer = linkedSignal<GameItem | undefined>(() =>
    randomAnswer(this.pool().items, null),
  );

  /** Guesses this round, oldest first. A new answer clears them. */
  protected readonly guessIds = linkedSignal<GameItem | undefined, string[]>({
    source: this.answer,
    computation: () => [],
  });

  /** Whether the hint is open this round. A new answer closes it. */
  protected readonly hintShown = linkedSignal<GameItem | undefined, boolean>({
    source: this.answer,
    computation: () => false,
  });

  protected readonly roundsSolved = signal(0);
  private readonly justSolved = signal(false);
  private readonly justShowedHint = signal(false);

  protected readonly solved = computed(() => {
    const answer = this.answer();
    return answer !== undefined && this.guessIds().includes(answer.id);
  });

  /**
   * This mode's Endless streak: the saved row for a logged-in player, otherwise this
   * device's. For a guest, a round left open last visit counts as given up; the stored
   * value stays open, so it resumes as 0 again until the next guess or give-up saves it.
   */
  protected readonly streak = linkedSignal<EndlessStatRow | null | undefined, EndlessStreak>({
    source: () => (this.saved.hasValue() ? this.saved.value() : undefined),
    computation: (row) =>
      row === undefined
        ? resumeStreak(this.endlessStorage.load(this.mode(), this.userId()))
        : streakFromRow(row),
  });

  /** True once the player gave up this round; shows the answer like a win does. */
  protected readonly gaveUp = linkedSignal<GameItem | undefined, boolean>({
    source: this.answer,
    computation: () => false,
  });

  /** Newest guess first, like the daily board. */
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

  protected readonly remaining = computed(() => {
    const guessed = new Set(this.guessIds());
    return this.pool().items.filter((item) => !guessed.has(item.id));
  });

  protected readonly lastGuessSummary = computed(() => {
    const row = this.rows()[0];
    if (!row) return '';
    if (row.correct) return `${row.name} is correct!`;
    const count = (state: string) => row.tiles.filter((t) => t.verdict.state === state).length;
    return `${row.name}: ${count('correct')} correct, ${count('partial')} partial, ${count('wrong')} wrong.`;
  });

  protected readonly guessesToHint = computed(() =>
    Math.max(0, HINT_AFTER - this.guessIds().length),
  );

  protected readonly hint = computed(() => {
    const answer = this.answer();
    return answer ? this.pool().hint(answer.id) : null;
  });

  constructor() {
    // The guess box disappears on a win, so move focus to the result.
    effect(() => {
      const heading = this.resultHeading();
      if (heading && this.justSolved()) heading.nativeElement.focus();
    });
    // The hint button disappears when clicked, so move focus to the hint.
    effect(() => {
      const hint = this.hintText();
      if (hint && this.justShowedHint()) hint.nativeElement.focus();
    });
  }

  protected pick(item: GameItem): void {
    if (this.solved() || this.gaveUp()) return;
    this.guessIds.update((ids) => [...ids, item.id]);
    this.setStreak(afterGuess(this.streak(), this.solved()));
    if (this.solved()) {
      this.roundsSolved.update((n) => n + 1);
      this.justSolved.set(true);
      this.saveRound(true);
    }
  }

  protected giveUp(): void {
    this.setStreak(afterGiveUp(this.streak()));
    this.saveRound(false);
    this.gaveUp.set(true);
    this.justSolved.set(true); // reuses the focus move to the result heading
  }

  protected showHint(): void {
    this.hintShown.set(true);
    this.justShowedHint.set(true);
  }

  private setStreak(streak: EndlessStreak): void {
    this.streak.set(streak);
    this.endlessStorage.save(this.mode(), streak, this.userId());
  }

  /** Records a finished round for a logged-in player; the saved row becomes the streak shown. */
  private saveRound(solved: boolean): void {
    this.send({ guesses: this.guessIds().length, solved });
  }

  /** Sends the rounds that couldn't be saved again. The button disappears, so focus moves to the result. */
  protected retrySave(): void {
    this.resultHeading()?.nativeElement.focus();
    this.send();
  }

  private send(round?: EndlessRound): void {
    const userId = this.userId();
    if (!userId) return;
    this.saveError.set(null);
    this.endlessSync.sync(userId, this.mode(), round).then(
      // Also clears an earlier loading error; the streak shown follows this row.
      (row) => this.saved.set(row),
      () =>
        this.saveError.set(
          'This round couldn’t be saved to your stats yet. It’s kept on this device and sent with your next round.',
        ),
    );
  }

  protected nextRound(): void {
    this.saveError.set(null);
    this.justSolved.set(false);
    this.justShowedHint.set(false);
    this.answer.set(randomAnswer(this.pool().items, this.answer()?.id ?? null));
    // The result box (and its button) is gone, so put focus back in the guess box.
    afterNextRender(
      () =>
        this.host.nativeElement.querySelector<HTMLInputElement>('input[role=combobox]')?.focus(),
      { injector: this.injector },
    );
  }
}
