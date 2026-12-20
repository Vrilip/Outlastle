import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ModeCard, ModeStatus } from './mode-card';

@Component({
  imports: [ModeCard],
  template: `<ul>
    <li
      app-mode-card
      mode="rig"
      title="Rig"
      description="Guess the Rig."
      [status]="status()"
      [statusText]="text()"
    ></li>
  </ul>`,
})
class Host {
  readonly status = signal<ModeStatus>('solved');
  readonly text = signal('Solved in 3 guesses');
}

describe('ModeCard', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('has Daily and Endless buttons and shows the status in words', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const li: HTMLElement = fixture.nativeElement.querySelector('li');
    const links = [...li.querySelectorAll('a')].map((a) => [
      a.textContent?.trim(),
      a.getAttribute('aria-label'),
      a.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['Daily', 'Daily Rig puzzle', '/play/rig'],
      ['Endless', 'Endless Rig', '/endless/rig'],
    ]);
    expect(li.textContent).toContain('Solved in 3 guesses');
    expect(li.classList).toContain('mode-card--solved');
  });

  it('has no link for a mode that is not ready', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.status.set('soon');
    fixture.componentInstance.text.set('Coming soon');
    await fixture.whenStable();
    const li: HTMLElement = fixture.nativeElement.querySelector('li');
    expect(li.querySelector('a')).toBeNull();
    expect(li.textContent).toContain('Coming soon');
  });
});
