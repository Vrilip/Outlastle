import { TestBed } from '@angular/core/testing';
import { EndlessStatRow } from '../game/endless';
import { EndlessStatsService } from './endless-stats.service';
import { EndlessStorageService } from './endless-storage.service';
import { EndlessSyncService } from './endless-sync.service';

const row = (current: number): EndlessStatRow => ({
  mode: 'rig',
  rounds_solved: 1,
  total_guesses: 1,
  current_streak: current,
  best_streak: 9,
});
const WIN = { guesses: 3, solved: true };
const GAVE_UP = { guesses: 0, solved: false };

describe('EndlessSyncService', () => {
  const record = vi.fn(async (_mode: string, _guesses: number, _solved: boolean) => row(1));
  const get = vi.fn(async () => row(7));
  let sync: EndlessSyncService;
  let storage: EndlessStorageService;

  beforeEach(() => {
    localStorage.clear();
    record.mockReset().mockResolvedValue(row(1));
    get.mockClear();
    TestBed.configureTestingModule({
      providers: [{ provide: EndlessStatsService, useValue: { record, get } }],
    });
    sync = TestBed.inject(EndlessSyncService);
    storage = TestBed.inject(EndlessStorageService);
  });

  it('only reads the row when there is nothing to send', async () => {
    expect(await sync.sync('u1', 'rig')).toEqual(row(7));
    expect(record).not.toHaveBeenCalled();
  });

  it('keeps rounds it could not send, and sends them first next time, in order', async () => {
    record.mockRejectedValue(new Error('offline'));
    await expect(sync.sync('u1', 'rig', GAVE_UP)).rejects.toThrow('offline');
    await expect(sync.sync('u1', 'rig', WIN)).rejects.toThrow('offline');
    expect(storage.loadUnsent('rig', 'u1')).toEqual([GAVE_UP, WIN]);

    record.mockReset().mockResolvedValue(row(2));
    expect(await sync.sync('u1', 'rig', { guesses: 5, solved: true })).toEqual(row(2));
    expect(record.mock.calls).toEqual([
      ['rig', 0, false],
      ['rig', 3, true],
      ['rig', 5, true],
    ]);
    expect(storage.loadUnsent('rig', 'u1')).toEqual([]);
  });

  it('does not send a round again that got through before a later one failed', async () => {
    storage.saveUnsent('rig', 'u1', [GAVE_UP, WIN]);
    record.mockResolvedValueOnce(row(0)).mockRejectedValueOnce(new Error('offline'));
    await expect(sync.sync('u1', 'rig')).rejects.toThrow('offline');
    expect(storage.loadUnsent('rig', 'u1')).toEqual([WIN]);
  });

  it('waits for the round before, so two rounds cannot arrive out of order', async () => {
    let finish!: (r: EndlessStatRow) => void;
    record.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    const first = sync.sync('u1', 'rig', WIN);
    const second = sync.sync('u1', 'rig', GAVE_UP);
    await vi.waitFor(() => expect(finish).toBeDefined());
    expect(record).toHaveBeenCalledTimes(1);
    finish(row(1));
    await Promise.all([first, second]);
    expect(record.mock.calls.map((c) => c[2])).toEqual([true, false]);
  });

  it('keeps giving up before sending it, but not a win, which would count twice', async () => {
    record.mockReturnValue(new Promise(() => undefined));
    void sync.sync('u1', 'rig', GAVE_UP);
    await vi.waitFor(() => expect(record).toHaveBeenCalled());
    expect(storage.loadUnsent('rig', 'u1')).toEqual([GAVE_UP]);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: EndlessStatsService, useValue: { record, get } }],
    });
    record.mockClear();
    void TestBed.inject(EndlessSyncService).sync('u1', 'amp', WIN);
    await vi.waitFor(() => expect(record).toHaveBeenCalled());
    expect(storage.loadUnsent('amp', 'u1')).toEqual([]);
  });

  it('keeps accounts and modes apart', async () => {
    storage.saveUnsent('rig', 'u1', [WIN]);
    await sync.sync('u2', 'rig');
    await sync.sync('u1', 'amp');
    expect(record).not.toHaveBeenCalled();
  });
});
