import { TestBed } from '@angular/core/testing';
import { ResultRow } from '../../game/stats';
import { DailyCharts } from './daily-charts';

describe('DailyCharts', () => {
  async function render(results: ResultRow[]) {
    const fixture = TestBed.createComponent(DailyCharts);
    fixture.componentRef.setInput('results', results);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }
  const row = (mode: ResultRow['mode'], guesses: number): ResultRow => ({
    mode,
    puzzle_date: '2026-12-14',
    guesses,
    solved: true,
  });
  const text = (el: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim();

  it('draws both charts as tables, with every value written out', async () => {
    const el = await render([row('character', 2), row('character', 6), row('rig', 2)]);
    const [averages, distribution] = el.querySelectorAll('table');
    expect(text(averages.querySelector('caption'))).toContain('Average guesses per mode');
    expect([...averages.querySelectorAll('tbody tr')].map(text)).toEqual([
      'Character 4',
      'Trials map —',
      'Rig 2',
      'Amp —',
    ]);
    expect(text(distribution.querySelectorAll('tbody tr')[1])).toBe('2 2 67%');
  });

  it('sizes bars against the longest one, with no bar for an empty mode', async () => {
    const el = await render([row('character', 4), row('rig', 2)]);
    const rows = [...el.querySelectorAll('table')[0].querySelectorAll('tbody tr')];
    const share = (tr: Element) =>
      tr.querySelector<HTMLElement>('.bar')?.style.getPropertyValue('--share');
    expect(rows.map(share)).toEqual(['1', undefined, '0.5', undefined]);
  });

  it('says so when nothing is solved yet', async () => {
    const el = await render([]);
    expect(el.querySelector('table')).toBeNull();
    expect(el.textContent).toContain('once a daily puzzle is solved');
  });
});
