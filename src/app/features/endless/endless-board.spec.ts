import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { AuthService } from '../../core/auth.service';
import { EndlessStatsService } from '../../data/endless-stats.service';
import { EndlessStatRow } from '../../game/endless';
import { buildPool } from '../../game/modes/mode';
import { RigOption, rigMode, rigOptionId } from '../../game/modes/rig';
import { GuessInput } from '../../shared/guess-input/guess-input';
import { EndlessBoard } from './endless-board';

function rig(rigId: string, tier: number): RigOption {
  return {
    id: rigOptionId(rigId, tier),
    name: `${rigId} ${tier}`,
    rigId,
    rigName: rigId,
    tier,
    upgradeName: '',
    cooldownSeconds: [60],
    uses: 1,
    rangeM: [5],
    durationSeconds: 5,
  };
}

const pool = buildPool(rigMode, [rig('stun', 1), rig('blind', 1), rig('jammer', 1)]);
const STORAGE_KEY = 'outlastle:endless:rig';

describe('EndlessBoard', () => {
  let configured = false;

  beforeEach(() => {
    configured = false;
    localStorage.clear();
    // The first round's answer is the first item; later rounds take the first one left.
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });
  afterEach(() => vi.restoreAllMocks());

  /** A guest unless `user` is given; `stats` stands in for the database. */
  async function setup(user: { id: string } | null = null, stats?: Partial<EndlessStatsService>) {
    // Providers can only be set before the first board is made in a test.
    if (!configured) {
      TestBed.overrideProvider(AuthService, { useValue: { user: signal(user) } });
      if (stats) TestBed.overrideProvider(EndlessStatsService, { useValue: stats });
      configured = true;
    }
    const fixture = TestBed.createComponent(EndlessBoard);
    fixture.componentRef.setInput('pool', pool);
    fixture.componentRef.setInput('mode', 'rig');
    fixture.componentRef.setInput('inputLabel', 'Guess the Rig');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const guess = async (id: string) => {
      const input = fixture.debugElement.query(By.directive(GuessInput))
        .componentInstance as GuessInput;
      input.picked.emit(pool.items.find((item) => item.id === id)!);
      await fixture.whenStable();
    };
    const click = async (text: string) => {
      [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!.click();
      await fixture.whenStable();
    };
    return { el, guess, click };
  }

  it('counts solved rounds in a row and saves them for the mode', async () => {
    const { el, guess, click } = await setup();
    await guess('stun-t1');
    expect(el.querySelector('h2')?.textContent).toContain('Solved in 1 guess!');
    await click('Next round');
    await guess('blind-t1');
    expect(el.textContent).toContain('Streak: 2 · Best: 2');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
      current: 2,
      best: 2,
      open: false,
    });
  });

  it('giving up shows the answer and resets the streak, keeping the best', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ current: 3, best: 3, open: false }));
    const { el, click } = await setup();
    await click('Give up');
    expect(el.querySelector('h2')?.textContent?.trim()).toBe('You gave up.');
    expect(el.textContent).toContain('The answer was stun 1.');
    expect(el.textContent).toContain('Streak: 0 · Best: 3');
  });

  it('counts a round left after a wrong guess as given up', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ current: 3, best: 3, open: false }));
    const first = await setup();
    await first.guess('blind-t1');
    expect(first.el.textContent).toContain('Streak: 3');

    const second = await setup();
    expect(second.el.textContent).toContain('Streak: 0 · Best: 3');
  });

  describe('logged in', () => {
    const saved = (current: number, best: number): EndlessStatRow => ({
      mode: 'rig',
      rounds_solved: 10,
      total_guesses: 40,
      current_streak: current,
      best_streak: best,
    });

    it('shows the saved streak and records a solved round', async () => {
      const record = vi.fn(async () => saved(5, 7));
      const { el, guess } = await setup({ id: 'u1' }, { get: async () => saved(4, 7), record });
      expect(el.textContent).toContain('Streak: 4 · Best: 7');
      await guess('blind-t1');
      await guess('stun-t1');
      expect(record).toHaveBeenCalledWith('rig', 2, true);
      expect(el.textContent).toContain('Streak: 5 · Best: 7');
    });

    it('records giving up', async () => {
      const record = vi.fn(async () => saved(0, 7));
      const { el, click } = await setup({ id: 'u1' }, { get: async () => saved(4, 7), record });
      await click('Give up');
      expect(record).toHaveBeenCalledWith('rig', 0, false);
      expect(el.textContent).toContain('Streak: 0 · Best: 7');
    });

    it('records a round left open last visit as given up', async () => {
      localStorage.setItem(
        `${STORAGE_KEY}:u1`,
        JSON.stringify({ current: 4, best: 7, open: true }),
      );
      const get = vi.fn(async () => saved(4, 7));
      const record = vi.fn(async () => saved(0, 7));
      const { el } = await setup({ id: 'u1' }, { get, record });
      expect(record).toHaveBeenCalledWith('rig', 0, false);
      expect(get).not.toHaveBeenCalled();
      expect(el.textContent).toContain('Streak: 0 · Best: 7');
    });

    it('says so when the saved streak cannot be loaded, and retries only between guesses', async () => {
      const get = vi.fn(async () => saved(4, 7)).mockRejectedValueOnce(new Error('offline'));
      const { el, guess, click } = await setup(
        { id: 'u1' },
        { get, record: async () => saved(0, 7) },
      );
      expect(el.querySelector('[role="alert"]')?.textContent).toContain(
        "Couldn't load your saved streak",
      );
      const retry = () =>
        [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Try again');
      expect(retry()).toBeDefined();
      // Mid-round, reloading would count the open round as given up.
      await guess('blind-t1');
      expect(retry()).toBeUndefined();
      // A saved round brings the real streak back, so the message goes away.
      await click('Give up');
      expect(el.querySelector('[role="alert"]')).toBeNull();
      expect(el.textContent).toContain('Streak: 0 · Best: 7');
    });

    it('loads the saved streak when trying again', async () => {
      const get = vi.fn(async () => saved(4, 7)).mockRejectedValueOnce(new Error('offline'));
      const { el, click } = await setup({ id: 'u1' }, { get });
      await click('Try again');
      expect(el.textContent).toContain('Streak: 4 · Best: 7');
      expect(el.querySelector('[role="alert"]')).toBeNull();
    });

    it('still records leaving a round when the first try fails', async () => {
      localStorage.setItem(
        `${STORAGE_KEY}:u1`,
        JSON.stringify({ current: 9, best: 9, open: true }),
      );
      const get = vi.fn(async () => saved(9, 9));
      const record = vi.fn(async () => saved(0, 9)).mockRejectedValueOnce(new Error('offline'));
      const { el, click } = await setup({ id: 'u1' }, { get, record });
      await click('Try again');
      expect(record).toHaveBeenCalledTimes(2);
      expect(record).toHaveBeenLastCalledWith('rig', 0, false);
      expect(get).not.toHaveBeenCalled();
      expect(el.textContent).toContain('Streak: 0 · Best: 9');
    });

    it('does not count a round another account left open', async () => {
      localStorage.setItem(
        `${STORAGE_KEY}:u2`,
        JSON.stringify({ current: 2, best: 2, open: true }),
      );
      const record = vi.fn(async () => saved(0, 7));
      const { el } = await setup({ id: 'u1' }, { get: async () => saved(4, 7), record });
      expect(record).not.toHaveBeenCalled();
      expect(el.textContent).toContain('Streak: 4 · Best: 7');
    });

    it('saves a round again when asked, and moves focus to the result', async () => {
      const record = vi.fn(async () => saved(1, 1)).mockRejectedValueOnce(new Error('offline'));
      const { el, guess, click } = await setup({ id: 'u1' }, { get: async () => null, record });
      document.body.append(el);
      await guess('stun-t1');
      await click('Try again');
      expect(record.mock.calls).toEqual([
        ['rig', 1, true],
        ['rig', 1, true],
      ]);
      expect(el.querySelector('[role=alert]')).toBeNull();
      expect(document.activeElement).toBe(el.querySelector('h2'));
      el.remove();
    });

    it('says so when a round could not be saved', async () => {
      const record = vi.fn(async () => {
        throw new Error('offline');
      });
      const { el, guess } = await setup({ id: 'u1' }, { get: async () => null, record });
      await guess('stun-t1');
      expect(el.querySelector('[role=alert]')?.textContent).toContain('couldn’t be saved');
    });
  });
});
