import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AsyncState } from './async-state';

@Component({
  imports: [AsyncState],
  template: `
    <app-async-state
      [loading]="loading()"
      [error]="error()"
      [empty]="empty()"
      emptyText="No items"
      (retry)="retries = retries + 1"
    >
      <p class="content">Loaded</p>
    </app-async-state>
  `,
})
class Host {
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly empty = signal(false);
  retries = 0;
}

describe('AsyncState', () => {
  async function render(state: Partial<{ loading: boolean; error: string; empty: boolean }>) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.loading.set(state.loading ?? false);
    fixture.componentInstance.error.set(state.error ?? null);
    fixture.componentInstance.empty.set(state.empty ?? false);
    await fixture.whenStable();
    return fixture;
  }

  it('shows a status while loading', async () => {
    const el: HTMLElement = (await render({ loading: true })).nativeElement;
    expect(el.querySelector('[role="status"]')).toBeTruthy();
    expect(el.querySelector('.content')).toBeNull();
  });

  it('shows the error and retries on click', async () => {
    const fixture = await render({ error: 'Boom' });
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Boom');
    el.querySelector('button')?.click();
    expect(fixture.componentInstance.retries).toBe(1);
  });

  it('shows the empty text', async () => {
    const el: HTMLElement = (await render({ empty: true })).nativeElement;
    expect(el.textContent).toContain('No items');
  });

  it('shows the content when ready', async () => {
    const el: HTMLElement = (await render({})).nativeElement;
    expect(el.querySelector('.content')).toBeTruthy();
  });
});
