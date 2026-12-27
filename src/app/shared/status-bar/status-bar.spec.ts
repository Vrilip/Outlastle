import { TestBed } from '@angular/core/testing';
import { StatusBar, timeToReset } from './status-bar';

describe('timeToReset', () => {
  it('counts down to midnight in Skopje', () => {
    // 22:30:00 in Skopje (UTC+1 in winter).
    expect(timeToReset(new Date('2026-12-21T21:30:00Z'))).toBe('01:30:00');
  });

  it('gives a full day just after midnight', () => {
    expect(timeToReset(new Date('2026-12-21T23:00:01Z'))).toBe('23:59:59');
  });
});

describe('StatusBar', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.classList.remove('fx-off');
  });

  it('turns the screen effects off and remembers it', async () => {
    const fixture = TestBed.createComponent(StatusBar);
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.body.classList.contains('fx-off')).toBe(false);

    button.click();
    await fixture.whenStable();

    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.body.classList.contains('fx-off')).toBe(true);
    expect(localStorage.getItem('outlastle_fx')).toBe('off');
  });

  it('moves on to the new puzzle date at midnight', () => {
    // One second before midnight in Skopje.
    vi.useFakeTimers({ now: new Date('2026-12-27T22:59:59Z') });
    try {
      const fixture = TestBed.createComponent(StatusBar);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Puzzle 27.12.2026');
      vi.advanceTimersByTime(2000);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain('Puzzle 28.12.2026');
    } finally {
      vi.useRealTimers();
    }
  });

  it('starts with the effects off when that was saved', async () => {
    localStorage.setItem('outlastle_fx', 'off');
    const fixture = TestBed.createComponent(StatusBar);
    await fixture.whenStable();
    expect(document.body.classList.contains('fx-off')).toBe(true);
  });
});
