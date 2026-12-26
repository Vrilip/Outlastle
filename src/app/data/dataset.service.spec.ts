import { TestBed } from '@angular/core/testing';
import { dbError, stubDb } from '../../testing/stub-db';
import { DatasetService } from './dataset.service';

const added_on = '2026-12-13';

describe('DatasetService', () => {
  const load = (mode: Parameters<DatasetService['loadPool']>[0]) =>
    TestBed.inject(DatasetService).loadPool(mode);
  /** The tile texts of an item compared with itself: how each database value is shown. */
  const texts = (pool: Awaited<ReturnType<typeof load>>, id: string) =>
    pool.evaluate(id, id).map((tile) => tile.text);

  it('loads characters', async () => {
    const sent = stubDb([
      {
        id: 'marta',
        name: 'Marta',
        affiliation: ['Heretics'],
        game_origin: 'Outlast 2',
        gender: 'Female',
        career: ['Enforcer'],
        added_on,
      },
    ]);
    const pool = await load('character');
    expect(sent[0].target).toBe('characters');
    expect(pool.items[0]).toMatchObject({ id: 'marta', name: 'Marta', addedOn: added_on });
    expect(texts(pool, 'marta')).toEqual(['Heretics', 'Outlast 2', 'Female', 'Enforcer']);
  });

  it('loads maps', async () => {
    const sent = stubDb([
      {
        id: 'm1',
        name: 'Kill the Snitch',
        environment: 'Police Station',
        prime_asset: 'Coyle',
        objectives: 3,
        release_season: 'Season 0',
        type: 'TRIAL',
        added_on,
      },
    ]);
    const pool = await load('map');
    expect(sent[0].target).toBe('maps');
    expect(pool.items[0].addedOn).toBe(added_on);
    expect(texts(pool, 'm1')).toEqual(['Police Station', 'Coyle', '3', 'Season 0', 'TRIAL']);
  });

  it('loads Amps and shows the Invasion effect as Yes or No', async () => {
    const amp = { category: 'Tool', unlock_level: 5, effect_type: 'Stealth', added_on };
    const sent = stubDb([
      { ...amp, id: 'a1', name: 'One', has_invasion_effect: true },
      { ...amp, id: 'a2', name: 'Two', has_invasion_effect: false },
    ]);
    const pool = await load('amp');
    expect(sent[0].target).toBe('amps');
    expect(pool.items[0].addedOn).toBe(added_on);
    expect(texts(pool, 'a1')).toEqual(['Tool', '5', 'Yes', 'Stealth']);
    expect(texts(pool, 'a2')[2]).toBe('No');
  });

  it('makes every Rig tier its own answer, with both numbers of a pair', async () => {
    const sent = stubDb([
      {
        rig_id: 'barricade',
        tier: 4,
        upgrade_name: 'Quick Install',
        cooldown_seconds: '90, 3.5',
        uses: 1,
        range_m: '2',
        duration_seconds: 'Unlimited',
        added_on,
        rigs: { name: 'Barricade' },
      },
    ]);
    const pool = await load('rig');
    expect(sent[0].target).toBe('rig_tiers');
    expect(pool.items[0]).toMatchObject({
      id: 'barricade-t4',
      name: 'Barricade, Tier 4: Quick Install',
      addedOn: added_on,
    });
    expect(texts(pool, 'barricade-t4')).toEqual([
      'Barricade',
      '4',
      '90 s, 3.5 s',
      '1',
      '2 m',
      'Unlimited',
    ]);
  });

  it('says which dataset could not be loaded', async () => {
    stubDb(dbError('down'), 400);
    await expect(load('character')).rejects.toThrow('Could not load characters: down');
    await expect(load('map')).rejects.toThrow('Could not load maps: down');
    await expect(load('rig')).rejects.toThrow('Could not load Rigs: down');
    await expect(load('amp')).rejects.toThrow('Could not load Amps: down');
  });
});
