import { Component, computed, inject, input, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { EndlessStatsService } from '../../data/endless-stats.service';
import { FriendsService } from '../../data/friends.service';
import { ResultsService } from '../../data/results.service';
import { UsersService } from '../../data/users.service';
import { AsyncState } from '../../shared/async-state/async-state';
import { DailyStats } from '../../shared/daily-stats/daily-stats';
import { EndlessSummary } from '../../shared/endless-summary/endless-summary';

/**
 * A friend's stats, laid out like /stats. RLS only returns the profile of
 * someone you've added, so anyone else shows as not found.
 */
@Component({
  selector: 'app-user-stats',
  imports: [AsyncState, DailyStats, EndlessSummary, RouterLink],
  template: `
    <p><a routerLink="/stats">← My stats</a></p>
    @if (!data.hasValue() || !data.value().user) {
      <!-- The username replaces this once it has loaded. -->
      <h1>Friend's stats</h1>
    }
    <app-async-state
      [loading]="data.isLoading()"
      [error]="data.error() ? 'Could not load these stats. Check your connection.' : null"
      [empty]="data.hasValue() && !data.value().user"
      loadingText="Loading the stats…"
      emptyText="You can only see the stats of players you've added as friends. Find them with the search box at the top."
      (retry)="data.reload()"
    >
      @if (data.hasValue() && data.value().user; as user) {
        <h1>{{ user.username }}'s stats</h1>
        @if (!isMe()) {
          <p>
            <button type="button" class="link-button" [disabled]="removing()" (click)="remove()">
              Remove {{ user.username }} from friends
            </button>
          </p>
          @if (removeError()) {
            <p class="form-error" role="alert">{{ removeError() }}</p>
          }
        }

        <section aria-labelledby="friend-daily-heading">
          <h2 id="friend-daily-heading">Daily puzzles</h2>
          <app-daily-stats
            [profile]="user"
            [results]="data.value().results"
            [caption]="user.username + '’s daily results by mode'"
          />
        </section>

        <section aria-labelledby="friend-endless-heading">
          <h2 id="friend-endless-heading">Endless</h2>
          <app-endless-summary
            [rows]="data.value().endless"
            [caption]="user.username + '’s Endless results by mode'"
          />
        </section>
      }
    </app-async-state>
  `,
})
export class UserStats {
  /** Bound from the `:id` route parameter. */
  readonly id = input.required<string>();

  private readonly auth = inject(AuthService);
  private readonly users = inject(UsersService);
  private readonly results = inject(ResultsService);
  private readonly endlessStats = inject(EndlessStatsService);
  private readonly friends = inject(FriendsService);
  private readonly router = inject(Router);

  protected readonly removing = signal(false);
  protected readonly removeError = signal<string | null>(null);
  protected readonly isMe = computed(() => this.auth.user()?.id === this.id());

  protected readonly data = resource({
    params: () => this.id(),
    loader: async ({ params }) => {
      const user = await this.users.get(params);
      if (!user) return { user, results: [], endless: [] };
      const [results, endless] = await Promise.all([
        this.results.list(params),
        this.endlessStats.list(params),
      ]);
      return { user, results, endless };
    },
  });

  protected async remove(): Promise<void> {
    const userId = this.auth.user()?.id;
    if (!userId) return;
    this.removing.set(true);
    this.removeError.set(null);
    try {
      await this.friends.remove(userId, this.id());
      await this.router.navigateByUrl('/stats');
    } catch {
      this.removeError.set('Could not remove this friend. Check your connection and try again.');
    } finally {
      this.removing.set(false);
    }
  }
}
