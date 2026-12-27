import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LAUNCH_DAY, pickDaily } from '../../core/puzzle-day';
import { GuessStorageService } from '../../data/guess-storage.service';
import { ResultsService, SavedResult } from '../../data/results.service';
import { buildPool } from '../../game/modes/mode';
import { RigOption, rigMode, rigOptionId } from '../../game/modes/rig';
import { GuessInput } from '../../shared/guess-input/guess-input';
import { HINT_AFTER } from '../../shared/hint-box/hint-box';
import { GameBoard } from './game-board';

const rig = (tier: number): RigOption => ({
  id: rigOptionId('stun', tier),
  name: `Stun ${tier}`,
  rigId: 'stun',
  rigName: 'Stun',
  tier,
  upgradeName: '',
  cooldownSeconds: [60],
  uses: 1,
  rangeM: [5],
  durationSeconds: 5,
});

const DATE = '2026-12-20';
const DAY = LAUNCH_DAY + 3;
const KEY = `outlastle:${DATE}:rig`;
const pool = buildPool(rigMode, [1, 2, 3, 4, 5, 6, 7, 8].map(rig));
const answer = pickDaily(pool.items, pool.seed, DAY)!;
const wrong = pool.items.filter((item) => item.id !== answer.id);

describe('GameBoard', () => {
  const user = signal<{ id: string } | null>(null);
  const refreshProfile = vi.fn(async () => undefined);
  const find = vi.fn(async (): Promise<SavedResult | null> => null);
  const saveWin = vi.fn(async () => undefined);

  beforeEach(() => {
    localStorage.clear();
    user.set(null);
    refreshProfile.mockReset().mockResolvedValue(undefined);
    find.mockReset().mockResolvedValue(null);
    saveWin.mockReset().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { user, isLoggedIn: computed(() => user() !== null), refreshProfile },
        },
        { provide: ResultsService, useValue: { find, saveWin } },
      ],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(GameBoard);
    fixture.componentRef.setInput('pool', pool);
    fixture.componentRef.setInput('date', DATE);
    fixture.componentRef.setInput('day', DAY);
    fixture.componentRef.setInput('inputLabel', 'Guess the Rig');
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const input = () =>
      fixture.debugElement.query(By.directive(GuessInput))?.componentInstance as
        GuessInput | undefined;
    const button = (text: string) =>
      [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
    return {
      el,
      input,
      button,
      stable: () => fixture.whenStable(),
      guess: async (...items: { id: string }[]) => {
        for (const { id } of items) {
          input()!.picked.emit(pool.items.find((item) => item.id === id)!);
          await fixture.whenStable();
        }
      },
      click: async (text: string) => {
        button(text)!.click();
        await fixture.whenStable();
      },
      names: () => [...el.querySelectorAll('tbody th')].map((th) => th.textContent?.trim()),
    };
  }

  describe('guessing', () => {
    it('shows guesses newest first and stops offering them', async () => {
      const { input, guess, names, el } = await render();
      await guess(wrong[0], wrong[1]);
      expect(names()).toEqual([wrong[1].name, wrong[0].name]);
      const offered = input()!
        .options()
        .map((o) => o.id);
      expect(offered).toHaveLength(6);
      expect(offered).not.toContain(wrong[0].id);
      expect(el.textContent).toMatch(new RegExp(`${wrong[1].name}: \\d correct, \\d partial`));
    });

    it('keeps the board after a refresh', async () => {
      const first = await render();
      await first.guess(wrong[0], wrong[1]);
      expect((await render()).names()).toEqual([wrong[1].name, wrong[0].name]);
    });

    it('ends on the right answer, moves focus to the result and remembers the win', async () => {
      const { el, input, guess } = await render();
      await guess(wrong[0], answer);
      const heading = el.querySelector('h2');
      expect(heading?.textContent?.trim()).toBe('Solved in 2 guesses!');
      expect(document.activeElement).toBe(heading);
      expect(el.textContent).toContain(`The answer was ${answer.name}`);
      expect(input()).toBeUndefined();
      expect(localStorage.getItem(`${KEY}:solved`)).toBe('1');
    });
  });

  describe('hint', () => {
    it(`unlocks after ${HINT_AFTER} wrong guesses, and stays after a refresh`, async () => {
      const { el, guess, button, click } = await render();
      await guess(...wrong.slice(0, HINT_AFTER - 1));
      expect(button('Show hint')).toBeUndefined();
      expect(el.textContent).toContain('A hint unlocks after 1 more wrong guess.');
      await guess(wrong[HINT_AFTER - 1]);
      await click('Show hint');
      const hint = el.querySelector('.hint p');
      expect(hint?.textContent).toContain("the answer's Rig is Stun.");
      expect(document.activeElement).toBe(hint);
      expect((await render()).el.textContent).toContain("the answer's Rig is Stun.");
    });
  });

  describe('saving', () => {
    it('does not save for a guest, and asks them to log in', async () => {
      const { el, guess } = await render();
      await guess(answer);
      expect(find).not.toHaveBeenCalled();
      expect(saveWin).not.toHaveBeenCalled();
      expect(el.textContent).toContain('to save this result and keep your streak.');
    });

    it('saves a win once and reloads the streak', async () => {
      user.set({ id: 'u1' });
      const { el, guess } = await render();
      await guess(wrong[0]);
      expect(saveWin).not.toHaveBeenCalled();
      await guess(answer);
      expect(saveWin).toHaveBeenCalledExactlyOnceWith('u1', 'rig', DATE, 2);
      expect(refreshProfile).toHaveBeenCalledOnce();
      expect(el.textContent).toContain('Result saved.');
    });

    it('saves a win made as a guest after logging in', async () => {
      const { guess, stable } = await render();
      await guess(answer);
      TestBed.inject(GuessStorageService).claimGuestGames('u1'); // AuthService does this at login
      user.set({ id: 'u1' });
      await stable();
      expect(saveWin).toHaveBeenCalledExactlyOnceWith('u1', 'rig', DATE, 1);
    });

    it("does not save one account's win to another on the same browser", async () => {
      user.set({ id: 'u1' });
      await (await render()).guess(answer);
      saveWin.mockClear();
      user.set({ id: 'u2' });
      const { input, names } = await render();
      expect(saveWin).not.toHaveBeenCalled();
      expect(names()).toEqual([]);
      expect(input()).toBeDefined();
    });

    it('does not save again when the win is already in the database', async () => {
      localStorage.setItem(`${KEY}:u1`, JSON.stringify([answer.id]));
      user.set({ id: 'u1' });
      find.mockResolvedValue({ guesses: 1, solved: true });
      const { el } = await render();
      expect(el.textContent).toContain('Solved in 1 guess!');
      expect(saveWin).not.toHaveBeenCalled();
    });

    it('shows an error when saving fails, and can try again', async () => {
      user.set({ id: 'u1' });
      saveWin.mockRejectedValueOnce(new Error('Could not save your result: offline'));
      const { el, guess, click } = await render();
      await guess(answer);
      expect(el.querySelector('[role=alert]')?.textContent).toContain('offline');
      expect(refreshProfile).not.toHaveBeenCalled();
      await click('Try again');
      expect(saveWin).toHaveBeenCalledTimes(2);
      expect(el.textContent).toContain('Result saved.');
    });
  });

  it('does not let you replay a puzzle solved on another device', async () => {
    user.set({ id: 'u1' });
    find.mockResolvedValue({ guesses: 4, solved: true });
    const { el, input } = await render();
    expect(find).toHaveBeenCalledWith('u1', 'rig', DATE);
    expect(el.querySelector('h2')?.textContent).toBe('Already solved today');
    expect(el.textContent).toContain("You solved today's puzzle in 4 guesses.");
    expect(input()).toBeUndefined();
  });

  it('shows an error when the saved result cannot be checked, and can retry', async () => {
    user.set({ id: 'u1' });
    find.mockRejectedValueOnce(new Error('offline'));
    const { el, input, click } = await render();
    expect(el.textContent).toContain('Could not check whether you already played today.');
    expect(input()).toBeUndefined();
    await click('Try again');
    expect(input()).toBeDefined();
  });
});
