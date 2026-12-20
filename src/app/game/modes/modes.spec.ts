import { Amp, ampMode } from './amp';
import { Character, characterMode } from './character';
import { compareSeasons, mapMode, TrialMap } from './map';
import { buildPool } from './mode';
import { parseDuration, RigOption, rigMode, rigOptionId } from './rig';

function rig(
  rigId: string,
  tier: number,
  cooldownSeconds: number[],
  uses: number,
  rangeM: number[] = [5],
  durationSeconds: number | null = 5,
): RigOption {
  return {
    id: rigOptionId(rigId, tier),
    name: `${rigId} ${tier}`,
    rigId,
    rigName: rigId,
    tier,
    upgradeName: '',
    cooldownSeconds,
    uses,
    rangeM,
    durationSeconds,
  };
}

describe('Rig mode', () => {
  const pool = buildPool(rigMode, [
    rig('stun', 1, [60], 1),
    rig('stun', 4, [45], 2, [5], 8),
    rig('blind', 4, [50], 1, [4.25, 1.5]),
    rig('barricade', 3, [72, 3.5], 2, [0], Infinity),
    rig('barricade', 4, [72, 2.5], 2, [0], Infinity),
  ]);
  const states = (guessId: string, answerId: string) =>
    pool.evaluate(guessId, answerId).map((t) => [t.label, t.verdict.state, t.verdict.arrow]);

  it('right Rig, wrong tier: Rig is partial, and cooldown/uses compare against the answer tier', () => {
    expect(states('stun-t1', 'stun-t4')).toEqual([
      ['Rig', 'partial', undefined],
      ['Tier', 'wrong', 'up'],
      ['Cooldown', 'wrong', 'down'],
      ['Uses', 'wrong', 'up'],
      ['Range', 'correct', undefined],
      ['Duration', 'wrong', 'up'],
    ]);
  });

  it('wrong Rig at the same tier: Rig is wrong', () => {
    expect(states('blind-t4', 'stun-t4')[0]).toEqual(['Rig', 'wrong', undefined]);
  });

  it("the hint names the answer's Rig", () => {
    expect(pool.hint('stun-t4')).toEqual({ label: 'Rig', text: 'stun' });
    expect(pool.hint('nope')).toBeNull();
  });

  it('the exact answer is correct everywhere', () => {
    expect(states('stun-t4', 'stun-t4').every(([, s]) => s === 'correct')).toBe(true);
  });

  it('formats cooldown in seconds', () => {
    expect(pool.evaluate('stun-t1', 'stun-t4')[2].text).toBe('60 s');
  });

  it('shows both cooldown values and both ranges', () => {
    expect(pool.evaluate('barricade-t3', 'barricade-t4')[2].text).toBe('72 s, 3.5 s');
    expect(pool.evaluate('blind-t4', 'stun-t4')[4].text).toBe('4.25 m, 1.5 m');
  });

  it('same cooldown but different install time is partial', () => {
    expect(states('barricade-t3', 'barricade-t4')[2]).toEqual(['Cooldown', 'partial', undefined]);
  });

  it('shows the duration, with Unlimited above every number', () => {
    expect(pool.evaluate('stun-t4', 'stun-t1')[5].text).toBe('8 s');
    expect(pool.evaluate('barricade-t3', 'stun-t4')[5].text).toBe('Unlimited');
    expect(states('barricade-t3', 'stun-t4')[5]).toEqual(['Duration', 'wrong', 'down']);
    expect(states('stun-t4', 'barricade-t3')[5]).toEqual(['Duration', 'wrong', 'up']);
    expect(states('barricade-t3', 'barricade-t4')[5]).toEqual(['Duration', 'correct', undefined]);
  });

  it('reads the duration text from the database', () => {
    expect(parseDuration('2.5')).toBe(2.5);
    expect(parseDuration('Unlimited')).toBe(Infinity);
    expect(parseDuration(null)).toBeNull();
  });
});

describe('Character mode', () => {
  const character = (
    id: string,
    affiliation: string[],
    gameOrigin: string,
    gender: string,
    career: string[],
  ): Character => ({
    id,
    name: id,
    affiliation,
    gameOrigin,
    gender,
    career,
  });
  const pool = buildPool(characterMode, [
    character('a', ['Murkoff', 'Ex-Pop'], 'The Outlast Trials', 'Male', ['Reagent', 'Doctor']),
    character('b', ['Murkoff'], 'Outlast', 'Female', ['Reagent']),
    character('c', ['Other'], 'Outlast 2', 'Male', ['Priest']),
  ]);
  const states = (guessId: string, answerId: string) =>
    pool.evaluate(guessId, answerId).map((t) => [t.label, t.verdict.state, t.verdict.arrow]);

  it('compares affiliation, game origin, gender and career', () => {
    expect(states('a', 'b')).toEqual([
      ['Affiliation', 'partial', undefined],
      ['Game origin', 'wrong', undefined],
      ['Gender', 'wrong', undefined],
      ['Career', 'partial', undefined],
    ]);
  });

  it('game origin never gets a Higher/Lower arrow', () => {
    expect(states('c', 'a')[1]).toEqual(['Game origin', 'wrong', undefined]);
  });

  it('affiliation is partial when at least one group is shared', () => {
    expect(states('b', 'a')[0]).toEqual(['Affiliation', 'partial', undefined]);
    expect(states('c', 'a')[0]).toEqual(['Affiliation', 'wrong', undefined]);
    expect(states('a', 'a')[0]).toEqual(['Affiliation', 'correct', undefined]);
  });

  it('career is partial when at least one career is shared, wrong when none is', () => {
    expect(states('b', 'a')[3]).toEqual(['Career', 'partial', undefined]);
    expect(states('c', 'a')[3]).toEqual(['Career', 'wrong', undefined]);
    expect(states('a', 'a')[3]).toEqual(['Career', 'correct', undefined]);
  });

  it('lists every career in the tile', () => {
    expect(pool.evaluate('a', 'b')[3].text).toBe('Reagent, Doctor');
  });
});

describe('Map mode', () => {
  const trial = (
    id: string,
    environment: string,
    primeAsset: string | null,
    objectives: number,
    releaseSeason: string,
    type: string,
  ): TrialMap => ({
    id,
    name: id,
    environment,
    primeAsset,
    objectives,
    releaseSeason,
    type,
  });
  const pool = buildPool(mapMode, [
    trial('a', 'Police Station', 'Leland Coyle', 13, 'Season 0', 'TRIAL'),
    trial('b', 'Courthouse', 'Leland Coyle', 5, 'Season 4', 'MK-CHALLENGE'),
  ]);

  it('compares environment, Prime Asset, objectives, season and type', () => {
    expect(pool.evaluate('a', 'b').map((t) => [t.label, t.verdict.state, t.verdict.arrow])).toEqual(
      [
        ['Environment', 'wrong', undefined],
        ['Prime Asset', 'correct', undefined],
        ['Objectives', 'wrong', 'down'],
        ['Release season', 'wrong', 'up'],
        ['Type', 'wrong', undefined],
      ],
    );
  });

  it("the hint gives the answer's environment", () => {
    expect(pool.hint('b')).toEqual({ label: 'Environment', text: 'Courthouse' });
  });

  it('orders the seasons by release', () => {
    const order = [
      'Season 0',
      'Full Release',
      'Season 1',
      'Season 1.1',
      'Season 1.2',
      'Season 2',
      'Season 10',
    ];
    for (let i = 1; i < order.length; i++) {
      expect(compareSeasons(order[i - 1], order[i])).toEqual({ state: 'wrong', arrow: 'up' });
      expect(compareSeasons(order[i], order[i - 1])).toEqual({ state: 'wrong', arrow: 'down' });
    }
    expect(compareSeasons('Season 1.1', 'Season 1.1')).toEqual({ state: 'correct' });
  });

  it('gives no arrow for a season it does not know', () => {
    expect(compareSeasons('Someday', 'Season 1')).toEqual({ state: 'wrong' });
  });
});

describe('Amp mode', () => {
  const amp = (
    id: string,
    category: string,
    unlockLevel: number,
    invasionEffect: 'Yes' | 'No',
    effectType: string,
  ): Amp => ({
    id,
    name: id,
    category,
    unlockLevel,
    invasionEffect,
    effectType,
  });
  const pool = buildPool(ampMode, [
    amp('a', 'Tool', 10, 'Yes', 'Stealth'),
    amp('b', 'Skill', 30, 'Yes', 'Speed'),
  ]);

  it('compares category, unlock level, Invasion effect and effect type', () => {
    expect(
      pool.evaluate('a', 'b').map((t) => [t.label, t.text, t.verdict.state, t.verdict.arrow]),
    ).toEqual([
      ['Category', 'Tool', 'wrong', undefined],
      ['Unlock level', '10', 'wrong', 'up'],
      ['Invasion effect', 'Yes', 'correct', undefined],
      ['Effect type', 'Stealth', 'wrong', undefined],
    ]);
  });
});
