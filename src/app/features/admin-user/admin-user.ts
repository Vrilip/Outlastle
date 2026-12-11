import { Component, input } from '@angular/core';

@Component({
  selector: 'app-admin-user',
  template: `
    <h1>User {{ id() }}</h1>
    <p>This user's streaks and history will appear here.</p>
  `,
})
export class AdminUser {
  /** Bound from the `:id` route parameter. */
  readonly id = input.required<string>();
}
