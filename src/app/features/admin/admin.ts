import { Component, computed, inject, resource, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { todaysPuzzle } from '../../core/puzzle-day';
import { filterUsers, UsersService } from '../../data/users.service';
import { plural } from '../../game/stats';
import { AsyncState } from '../../shared/async-state/async-state';
import { UserTable } from '../../shared/user-table/user-table';

/** Every user, with a search box that filters the table as you type. */
@Component({
  selector: 'app-admin',
  imports: [AsyncState, FormField, UserTable],
  template: `
    <h1>Admin</h1>
    <app-async-state
      [loading]="users.isLoading()"
      [error]="users.error() ? 'Could not load the users. Check your connection.' : null"
      [empty]="allUsers().length === 0"
      loadingText="Loading users…"
      emptyText="No users yet."
      (retry)="users.reload()"
    >
      <div role="search" aria-label="All users" class="user-search">
        <label for="user-search">Search by username</label>
        <input
          id="user-search"
          type="search"
          autocomplete="off"
          spellcheck="false"
          [formField]="searchForm.query"
        />
      </div>
      <p class="lede" role="status">{{ countText() }}</p>
      @if (shownUsers().length > 0) {
        <app-user-table [users]="shownUsers()" [today]="today" caption="Users" />
      }
    </app-async-state>
  `,
  styles: `
    .user-search {
      max-width: 24rem;
    }
    .user-search label {
      display: block;
      font-weight: 600;
      margin-bottom: 0.35rem;
    }
  `,
})
export class Admin {
  private readonly usersService = inject(UsersService);
  protected readonly today = todaysPuzzle().date;

  protected readonly users = resource({ loader: () => this.usersService.list() });
  protected readonly allUsers = computed(() => (this.users.hasValue() ? this.users.value() : []));

  private readonly model = signal({ query: '' });
  protected readonly searchForm = form(this.model);

  protected readonly shownUsers = computed(() => filterUsers(this.allUsers(), this.model().query));

  /** Read out by screen readers as the list changes, since the table itself is silent. */
  protected readonly countText = computed(() => {
    const shown = this.shownUsers().length;
    const total = this.allUsers().length;
    if (shown === 0) return 'No users match that search.';
    return shown === total
      ? `${plural(total, 'user', 'users')}.`
      : `Showing ${shown} of ${plural(total, 'user', 'users')}.`;
  });
}
