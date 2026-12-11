import { Component, input } from '@angular/core';

@Component({
  selector: 'app-play',
  template: `
    <h1>Play: {{ mode() }}</h1>
    <p>The {{ mode() }} puzzle comes here.</p>
  `,
})
export class Play {
  /** Bound from the `:mode` route parameter. */
  readonly mode = input.required<string>();
}
