import { Component, input, signal } from '@angular/core';

type CopyState = 'idle' | 'copied' | 'failed';

/** Copies text to the clipboard. If the browser blocks that, shows the text to copy by hand. */
@Component({
  selector: 'app-share-button',
  template: `
    <button type="button" (click)="copy()">Copy result</button>
    <span class="share-status" role="status">{{ state() === 'copied' ? 'Copied!' : '' }}</span>
    @if (state() === 'failed') {
      <label for="share-text">Copying didn't work. Select this text and copy it yourself:</label>
      <textarea id="share-text" readonly rows="8" [value]="text()"></textarea>
    }
  `,
  styles: `
    .share-status {
      margin-left: 0.75rem;
      color: var(--correct-text);
    }
    label {
      display: block;
      margin-top: 0.75rem;
    }
    textarea {
      width: 100%;
      max-width: 24rem;
      font: inherit;
    }
  `,
})
export class ShareButton {
  readonly text = input.required<string>();
  protected readonly state = signal<CopyState>('idle');

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text());
      this.state.set('copied');
    } catch {
      // No clipboard (older browser, blocked permission): fall back to manual copy.
      this.state.set('failed');
    }
  }
}
