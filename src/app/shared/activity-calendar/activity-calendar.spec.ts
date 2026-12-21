import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { todaysPuzzle } from '../../core/puzzle-day';
import { ResultRow } from '../../game/stats';
import { ActivityCalendar } from './activity-calendar';

@Component({
  imports: [ActivityCalendar],
  template: `<app-activity-calendar [results]="results()" />`,
})
class Host {
  readonly results = signal<ResultRow[]>([]);
}

describe('ActivityCalendar', () => {
  const today = todaysPuzzle().date;

  it('is a labelled table of the past year, with a square per day up to today', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[role="region"]')?.getAttribute('aria-label')).toBe(
      'Daily activity over the past year',
    );
    expect(el.querySelectorAll('thead th').length).toBe(54); // corner + 53 weeks
    expect(el.querySelectorAll('tbody tr').length).toBe(7);
    expect(el.querySelectorAll('td.level-0').length).toBeGreaterThanOrEqual(52 * 7);
    expect(el.textContent).toContain('No daily boards solved in the past year yet.');
  });

  it('colours today by boards solved and turns it gold for a first-try solve', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.results.set([
      { mode: 'character', puzzle_date: today, guesses: 3, solved: true },
      { mode: 'map', puzzle_date: today, guesses: 4, solved: true },
    ]);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const level2 = el.querySelector('td.level-2');
    expect(level2?.textContent).toContain('2 boards solved');
    expect(el.querySelector('td.gold')).toBeNull();

    fixture.componentInstance.results.update((rows) => [
      ...rows,
      { mode: 'rig', puzzle_date: today, guesses: 1, solved: true },
    ]);
    await fixture.whenStable();
    const gold = el.querySelector('td.gold');
    expect(gold?.classList).toContain('level-3');
    expect(gold?.textContent).toContain('3 boards solved, one on the first try');
    expect(el.textContent).toContain('3 boards solved on 1 day in the past year, 1 gold day');
  });
});
