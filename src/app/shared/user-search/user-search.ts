import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { FriendsService, UserMatch } from '../../data/friends.service';

/** How long to wait after the last key press before searching. */
const SEARCH_DELAY_MS = 250;

/**
 * The search box in the header, for logged-in players: finds players by
 * username and adds them as friends. A friend links to their stats instead.
 */
@Component({
  selector: 'app-user-search',
  imports: [RouterLink],
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'closeAndFocus()',
  },
  template: `
    <div role="search" aria-label="Players" class="user-search">
      <label for="user-search-input" class="sr-only">Find players by username</label>
      <input
        #searchInput
        id="user-search-input"
        type="search"
        placeholder="Find players"
        autocomplete="off"
        [value]="text()"
        (input)="onInput($event)"
        (click)="open.set(true)"
      />
      @if (showPanel()) {
        <div class="results">
          @if (matches.isLoading()) {
            <p>Searching…</p>
          } @else if (matches.error()) {
            <div role="alert">
              <p class="form-error">Couldn't search. Check your connection.</p>
              <button type="button" (click)="matches.reload()">Try again</button>
            </div>
          } @else if (found().length === 0) {
            <p>No players found.</p>
          } @else {
            <ul>
              @for (match of found(); track match.id) {
                <li>
                  <span class="name">{{ match.username }}</span>
                  @if (friendIds().has(match.id)) {
                    <a
                      [id]="'user-search-stats-' + match.id"
                      [routerLink]="['/users', match.id]"
                      (click)="close()"
                      >Stats<span class="sr-only"> of {{ match.username }}</span></a
                    >
                  } @else {
                    <button
                      type="button"
                      [disabled]="adding() === match.id"
                      [attr.aria-label]="'Add ' + match.username + ' as a friend'"
                      (click)="add(match)"
                    >
                      Add
                    </button>
                  }
                </li>
              }
            </ul>
          }
          @if (addError()) {
            <p class="form-error" role="alert">{{ addError() }}</p>
          }
        </div>
      }
      <p class="sr-only" role="status">{{ announcement() }}</p>
    </div>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    input[type='search'] {
      width: 9.5rem;
      padding: 0.3rem 0.6rem;
    }
    .results {
      position: absolute;
      z-index: 10;
      top: calc(100% + 0.25rem);
      right: 0;
      width: 16rem;
      max-width: calc(100vw - 2rem);
      padding: 0.5rem;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface);
      box-shadow: 0 4px 12px rgb(0 0 0 / 50%);

      p {
        margin: 0.25rem;
      }
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.25rem;
    }
    .name {
      overflow-wrap: anywhere;
    }
    button {
      padding: 0.2rem 0.75rem;
    }
  `,
})
export class UserSearch {
  private readonly auth = inject(AuthService);
  private readonly friends = inject(FriendsService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly searchInput = viewChild.required<ElementRef<HTMLInputElement>>('searchInput');

  /** What is typed in the box. */
  protected readonly text = signal('');
  /** The text that was searched for, a moment after typing stops. */
  private readonly term = signal('');
  protected readonly open = signal(false);
  protected readonly adding = signal<string | null>(null);
  protected readonly addError = signal<string | null>(null);
  private readonly added = signal<string | null>(null);
  /** Friends added from this box, shown as friends before the list has reloaded. */
  private readonly addedIds = signal<ReadonlySet<string>>(new Set());
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected readonly matches = resource({
    params: () => (this.term().length >= 2 ? this.term() : undefined),
    loader: ({ params }) => this.friends.search(params),
  });

  /** Ids of the player's friends, reloaded whenever a friend is added or removed. */
  private readonly friendList = resource({
    params: () => {
      const id = this.auth.user()?.id;
      return id ? { id, version: this.friends.changes() } : undefined;
    },
    loader: ({ params }) => this.friends.list(params.id),
  });

  /** Once loaded, only the list counts, so a friend removed on another page can be added again. */
  protected readonly friendIds = computed<ReadonlySet<string>>(() =>
    this.friendList.hasValue()
      ? new Set(this.friendList.value().map((f) => f.id))
      : this.addedIds(),
  );

  protected readonly found = computed(() => (this.matches.hasValue() ? this.matches.value() : []));

  protected readonly showPanel = computed(() => this.open() && this.term().length >= 2);

  /** Read out by screen readers: the number of players found, or who was just added. */
  protected readonly announcement = computed(() => {
    const added = this.added();
    if (added) return `${added} added to your friends.`;
    if (!this.showPanel() || this.matches.isLoading() || this.matches.error()) return '';
    const n = this.found().length;
    return n === 0 ? 'No players found.' : `${n} ${n === 1 ? 'player' : 'players'} found.`;
  });

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.text.set(value);
    this.open.set(true);
    this.added.set(null);
    this.addedIds.set(new Set());
    this.addError.set(null);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.term.set(value.trim()), SEARCH_DELAY_MS);
  }

  protected async add(match: UserMatch): Promise<void> {
    const userId = this.auth.user()?.id;
    if (!userId) return;
    this.adding.set(match.id);
    this.addError.set(null);
    try {
      await this.friends.add(userId, match.id);
      this.added.set(match.username);
      this.addedIds.update((ids) => new Set([...ids, match.id]));
      // The Add button is replaced by a Stats link: move focus there so it isn't lost.
      afterNextRender(
        () =>
          this.host.nativeElement
            .querySelector<HTMLElement>(`[id="user-search-stats-${match.id}"]`)
            ?.focus(),
        { injector: this.injector },
      );
    } catch {
      this.addError.set(`Couldn't add ${match.username}. Check your connection and try again.`);
    } finally {
      this.adding.set(null);
    }
  }

  protected close(): void {
    this.open.set(false);
  }

  protected closeAndFocus(): void {
    if (!this.open()) return;
    this.close();
    this.searchInput().nativeElement.focus();
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }
}
