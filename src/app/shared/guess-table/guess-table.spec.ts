import { TestBed } from '@angular/core/testing';
import { buildPool } from '../../game/modes/mode';
import { ampMode, Amp } from '../../game/modes/amp';
import { GuessTable } from './guess-table';

const amp = (id: string, unlockLevel: number): Amp => ({
  id,
  name: id.toUpperCase(),
  category: 'Tool',
  unlockLevel,
  invasionEffect: 'No',
  effectType: 'Speed',
});
const pool = buildPool(ampMode, [amp('a', 1), amp('b', 2), amp('c', 3)]);

describe('GuessTable', () => {
  async function render(guessIds: string[]) {
    const fixture = TestBed.createComponent(GuessTable);
    fixture.componentRef.setInput('pool', pool);
    fixture.componentRef.setInput('answerId', 'c');
    fixture.componentRef.setInput('guessIds', guessIds);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    return { el, status: () => el.querySelector('[role="status"]')?.textContent };
  }

  it('shows no table before the first guess, but keeps the live region ready', async () => {
    const { el, status } = await render([]);
    expect(el.querySelector('table')).toBeNull();
    expect(status()).toBe('');
  });

  it('lists the newest guess first and reads it out', async () => {
    const { el, status } = await render(['a', 'b']);
    const names = [...el.querySelectorAll('tbody th')].map((th) => th.textContent?.trim());
    expect(names).toEqual(['B', 'A']);
    expect(status()).toBe('B: 3 correct, 0 partial, 1 wrong.');
  });

  it('says when the newest guess is the answer', async () => {
    const { status } = await render(['a', 'c']);
    expect(status()).toBe('C is correct!');
  });
});
