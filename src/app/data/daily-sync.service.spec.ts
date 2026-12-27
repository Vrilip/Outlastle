import { TestBed } from '@angular/core/testing';
import { AuthService } from '../core/auth.service';
import { dayToDate, todaysPuzzle } from '../core/puzzle-day';
import { ModeKey } from '../game/modes/mode';
import { DailySyncService } from './daily-sync.service';
import { GuessStorageService } from './guess-storage.service';
import { ResultsService } from './results.service';

describe('DailySyncService', () => {
  const today = todaysPuzzle();
  const yesterday = dayToDate(today.day - 1);
  const list = vi.fn(async (_userId: string, _date: string): Promise<{ mode: ModeKey }[]> => []);
  const saveWin = vi.fn(async (..._args: unknown[]) => undefined);
  const refreshProfile = vi.fn(async () => undefined);
  let sync: DailySyncService;
  let storage: GuessStorageService;

  beforeEach(() => {
    localStorage.clear();
    list.mockReset().mockResolvedValue([]);
    saveWin.mockReset().mockResolvedValue(undefined);
    refreshProfile.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: { refreshProfile } },
        { provide: ResultsService, useValue: { list, saveWin } },
      ],
    });
    sync = TestBed.inject(DailySyncService);
    storage = TestBed.inject(GuessStorageService);
  });

  function solve(mode: ModeKey, date: string, guesses: number, userId?: string): void {
    storage.save(
      mode,
      date,
      Array.from({ length: guesses }, (_, i) => `g${i}`),
      userId,
    );
    storage.markSolved(mode, date, userId);
  }

  it('saves a win made as a guest once the player has logged in', async () => {
    solve('rig', today.date, 3);
    storage.claimGuestGames('u1');
    await sync.sync('u1');
    expect(saveWin.mock.calls).toEqual([['u1', 'rig', today.date, 3]]);
    expect(refreshProfile).toHaveBeenCalledTimes(1);
  });

  it("saves yesterday's win before today's, so the streak counts both", async () => {
    solve('amp', today.date, 2, 'u1');
    solve('map', yesterday, 5, 'u1');
    await sync.sync('u1');
    expect(saveWin.mock.calls.map((c) => c[2])).toEqual([yesterday, today.date]);
  });

  it('asks for nothing when there is no win on this device', async () => {
    storage.save('rig', today.date, ['wrong'], 'u1');
    await sync.sync('u1');
    expect(list).not.toHaveBeenCalled();
    expect(saveWin).not.toHaveBeenCalled();
  });

  it('skips a win that is already saved', async () => {
    solve('rig', today.date, 3, 'u1');
    list.mockResolvedValue([{ mode: 'rig' }]);
    await sync.sync('u1');
    expect(saveWin).not.toHaveBeenCalled();
    expect(refreshProfile).not.toHaveBeenCalled();
  });

  it("never sends another account's win", async () => {
    solve('rig', today.date, 3, 'u2');
    await sync.sync('u1');
    expect(saveWin).not.toHaveBeenCalled();
  });

  it('saves once for calls at the same time, and tries again after a failure', async () => {
    solve('rig', today.date, 3, 'u1');
    saveWin.mockRejectedValueOnce(new Error('offline'));
    const calls = [sync.sync('u1'), sync.sync('u1')];
    expect((await Promise.allSettled(calls)).map((r) => r.status)).toEqual([
      'rejected',
      'rejected',
    ]);
    expect(saveWin).toHaveBeenCalledTimes(1);
    await sync.sync('u1');
    expect(saveWin).toHaveBeenCalledTimes(2);
  });
});
