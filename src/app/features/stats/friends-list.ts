import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService, Profile } from '../../core/auth.service';
import { todaysPuzzle } from '../../core/puzzle-day';
import { FriendsService } from '../../data/friends.service';
import { plural, shownStreak } from '../../game/stats';
import { AsyncState } from '../../shared/async-state/async-state';

/**
 * The player's friends, beside their stats. Hovering over (or tabbing to) a friend
 * shows their daily streaks; clicking opens their stats page.
 */
@Component({
  selector: 'app-friends-list',
  imports: [AsyncState, RouterLink],
  template: `
    <h2 id="friends-heading">Friends</h2>
    <app-async-state
      [loading]="friends.isLoading()"
      [error]="friends.error() ? 'Could not load your friends.' : null"
      [empty]="friends.hasValue() && friends.value().length === 0"
      loadingText="Loading friends…"
      emptyText="No friends yet. Find players with the search box at the top."
      (retry)="friends.reload()"
    >
      <ul>
        @for (friend of friendRows(); track friend.id) {
          <li
            class="friend"
            (keydown.escape)="dismissed.set(friend.id)"
            (mouseleave)="dismissed.set(null)"
            (focusout)="dismissed.set(null)"
          >
            <a
              [routerLink]="['/users', friend.id]"
              [attr.aria-describedby]="'friend-tip-' + friend.id"
              >{{ friend.username }}</a
            >
            <div
              class="tip"
              role="tooltip"
              [id]="'friend-tip-' + friend.id"
              [class.dismissed]="dismissed() === friend.id"
            >
              <strong>Daily streaks</strong>
              <span>Current: {{ friend.current }}</span>
              <span>Longest: {{ friend.longest }}</span>
              <span>Perfect: {{ friend.perfect }}</span>
            </div>
          </li>
        }
      </ul>
    </app-async-state>
  `,
  styles: `
    h2 {
      margin-top: 0;
      font-size: 1.2rem;
    }
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .friend {
      position: relative;
      padding: 0.25rem 0;
    }
    a {
      display: block;
      overflow-wrap: anywhere;
    }
    .tip {
      display: none;
      position: absolute;
      z-index: 10;
      top: 0;
      right: 100%;
      width: 10rem;
      margin-right: 0.5rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface);
      box-shadow: 0 4px 12px rgb(0 0 0 / 50%);
      flex-direction: column;
      font-size: 0.9rem;
    }
    /* Fills the gap to the name, so the pointer can move onto the streaks without closing them. */
    .tip::after {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      left: 100%;
      width: 0.6rem;
    }
    /* Hovering keeps it open while the pointer moves onto it; Escape hides it. */
    .friend:hover .tip,
    .friend:focus-within .tip {
      display: flex;
    }
    .friend .tip.dismissed {
      display: none;
    }
    @media (max-width: 48rem) {
      .tip {
        top: 100%;
        right: auto;
        left: 0;
        margin: 0;
      }
    }
  `,
})
export class FriendsList {
  private readonly auth = inject(AuthService);
  private readonly friendsService = inject(FriendsService);
  private readonly today = todaysPuzzle().date;

  /** The friend whose streaks were hidden with Escape, until the pointer or focus leaves. */
  protected readonly dismissed = signal<string | null>(null);

  protected readonly friends = resource({
    params: () => {
      const id = this.auth.user()?.id;
      return id ? { id, version: this.friendsService.changes() } : undefined;
    },
    loader: ({ params }) => this.friendsService.list(params.id),
  });

  protected readonly friendRows = computed(() =>
    (this.friends.hasValue() ? this.friends.value() : []).map((f) => this.row(f)),
  );

  private row(friend: Profile) {
    const days = (n: number) => plural(n, 'day', 'days');
    return {
      id: friend.id,
      username: friend.username,
      current: days(shownStreak(friend.current_streak, friend.last_solved_date, this.today)),
      longest: days(friend.longest_streak),
      perfect: days(shownStreak(friend.perfect_streak, friend.last_perfect_date, this.today)),
    };
  }
}
