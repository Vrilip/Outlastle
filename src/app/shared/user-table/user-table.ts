import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Profile } from '../../core/auth.service';
import { displayDate, skopjeDate } from '../../core/puzzle-day';
import { shownStreak } from '../../game/stats';

/** A table of users for the admin page. Each username links to that user's page. */
@Component({
  selector: 'app-user-table',
  imports: [RouterLink],
  template: `
    <div class="table-scroll" role="region" [attr.aria-label]="caption()" tabindex="0">
      <table class="data-table">
        <caption class="sr-only">
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">Username</th>
            <th scope="col">Role</th>
            <th scope="col">Current streak</th>
            <th scope="col">Longest streak</th>
            <th scope="col">Last solved</th>
            <th scope="col">Joined</th>
          </tr>
        </thead>
        <tbody>
          @for (user of users(); track user.id) {
            <tr>
              <th scope="row">
                <a [routerLink]="['/admin/users', user.id]">{{ user.username }}</a>
              </th>
              <td>{{ user.role === 'admin' ? 'Admin' : 'Player' }}</td>
              <td>{{ currentStreak(user) }}</td>
              <td>{{ user.longest_streak }}</td>
              <td>{{ user.last_solved_date ? date(user.last_solved_date) : '—' }}</td>
              <td>{{ joined(user) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class UserTable {
  readonly users = input.required<readonly Profile[]>();
  /** Today's puzzle date ("YYYY-MM-DD"), for showing 0 for a streak that has lapsed. */
  readonly today = input.required<string>();
  readonly caption = input('Users');

  protected currentStreak(user: Profile): number {
    return shownStreak(user.current_streak, user.last_solved_date, this.today());
  }

  protected date(isoDate: string): string {
    return displayDate(isoDate);
  }

  protected joined(user: Profile): string {
    return user.created_at ? displayDate(skopjeDate(new Date(user.created_at))) : '—';
  }
}
