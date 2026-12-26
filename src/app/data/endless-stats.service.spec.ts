import { TestBed } from '@angular/core/testing';
import { dbError, stubDb } from '../../testing/stub-db';
import { EndlessStatsService } from './endless-stats.service';

const ROW = {
  mode: 'map',
  rounds_solved: 4,
  total_guesses: 10,
  current_streak: 1,
  best_streak: 3,
};

describe('EndlessStatsService', () => {
  const service = () => TestBed.inject(EndlessStatsService);

  it("lists one user's stats and skips modes the app does not know", async () => {
    const sent = stubDb([ROW, { ...ROW, mode: 'retired' }]);
    expect(await service().list('u1')).toEqual([ROW]);
    expect(sent[0]).toMatchObject({ target: 'endless_stats', params: { user_id: 'eq.u1' } });
  });

  it('gets one mode, or null before the first round', async () => {
    const sent = stubDb([]);
    expect(await service().get('u1', 'map')).toBeNull();
    expect(sent[0].params).toMatchObject({ user_id: 'eq.u1', mode: 'eq.map' });
  });

  it('records a round through the database function, never by writing the table', async () => {
    const sent = stubDb(ROW);
    expect(await service().record('map', 3, true)).toEqual(ROW);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      method: 'POST',
      target: 'rpc/record_endless_round',
      body: { p_mode: 'map', p_guesses: 3, p_solved: true },
    });
  });

  it('passes on errors', async () => {
    stubDb(dbError('down'), 400);
    await expect(service().list('u1')).rejects.toThrow('Could not load the Endless stats: down');
    await expect(service().get('u1', 'map')).rejects.toThrow('Could not load your Endless streak');
    await expect(service().record('map', 3, true)).rejects.toThrow('Could not save this round');
  });
});
