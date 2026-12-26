import { TestBed } from '@angular/core/testing';
import { dbError, stubDb } from '../../testing/stub-db';
import { SUPABASE } from '../core/supabase.client';
import { ResultsService } from './results.service';

const DATE = '2026-12-20';

describe('ResultsService', () => {
  const service = () => TestBed.inject(ResultsService);

  it('finds a result by user, mode and day', async () => {
    const sent = stubDb([{ guesses: 3, solved: true }]);
    expect(await service().find('u1', 'rig', DATE)).toEqual({ guesses: 3, solved: true });
    expect(sent[0]).toMatchObject({
      method: 'GET',
      target: 'game_results',
      params: { user_id: 'eq.u1', mode: 'eq.rig', puzzle_date: `eq.${DATE}` },
    });
  });

  it('gives null when the puzzle is not finished yet', async () => {
    stubDb([]);
    expect(await service().find('u1', 'rig', DATE)).toBeNull();
  });

  it('lists one user, oldest first, and skips modes the app does not know', async () => {
    const row = { mode: 'rig', puzzle_date: DATE, guesses: 3, solved: true };
    const sent = stubDb([row, { ...row, mode: 'retired' }]);
    expect(await service().list('u1')).toEqual([row]);
    expect(sent[0].params).toMatchObject({ user_id: 'eq.u1', order: 'puzzle_date.asc' });
    expect(sent[0].params).not.toHaveProperty('puzzle_date');
  });

  it('can list a single day', async () => {
    const sent = stubDb([]);
    await service().list('u1', DATE);
    expect(sent[0].params['puzzle_date']).toBe(`eq.${DATE}`);
  });

  it('saves a win', async () => {
    const sent = stubDb(null, 201);
    await service().saveWin('u1', 'amp', DATE, 4);
    expect(sent[0]).toMatchObject({
      method: 'POST',
      target: 'game_results',
      body: { user_id: 'u1', mode: 'amp', puzzle_date: DATE, guesses: 4, solved: true },
    });
  });

  it('treats a win that is already saved as done', async () => {
    stubDb(dbError('duplicate key', '23505'), 409);
    await expect(service().saveWin('u1', 'amp', DATE, 4)).resolves.toBeUndefined();
  });

  it('passes on any other error', async () => {
    stubDb(dbError('not allowed', '42501'), 403);
    await expect(service().saveWin('u1', 'amp', DATE, 4)).rejects.toThrow(
      'Could not save your result: not allowed',
    );
    await expect(service().find('u1', 'amp', DATE)).rejects.toThrow('not allowed');
    await expect(service().list('u1')).rejects.toThrow('Could not load the results');
  });

  it('says to check the connection when a win cannot be sent', async () => {
    const saveWin = vi.fn(async () => ({ error: { message: 'TypeError: Failed to fetch' } }));
    TestBed.configureTestingModule({
      providers: [{ provide: SUPABASE, useValue: { from: () => ({ insert: saveWin }) } }],
    });
    await expect(
      TestBed.inject(ResultsService).saveWin('u1', 'rig', '2026-12-20', 1),
    ).rejects.toThrow('Could not save your result. Check your connection and try again.');
  });
});
