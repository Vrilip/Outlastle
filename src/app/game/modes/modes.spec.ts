import { buildPool } from './mode';
import { RigOption, rigMode, rigOptionId } from './rig';

function rig(rigId: string, tier: number, cooldownSeconds: number, uses: number): RigOption {
  return { id: rigOptionId(rigId, tier), name: `${rigId} ${tier}`, rigId, rigName: rigId, tier, upgradeName: '', cooldownSeconds, uses };
}

describe('Rig mode', () => {
  const pool = buildPool(rigMode, [rig('stun', 1, 60, 1), rig('stun', 4, 45, 2), rig('blind', 4, 50, 1)]);
  const states = (guessId: string, answerId: string) =>
    pool.evaluate(guessId, answerId).map((t) => [t.label, t.verdict.state, t.verdict.arrow]);

  it('right Rig, wrong tier: Rig is partial, and cooldown/uses compare against the answer tier', () => {
    expect(states('stun-t1', 'stun-t4')).toEqual([
      ['Rig', 'partial', undefined],
      ['Tier', 'wrong', 'up'],
      ['Cooldown', 'wrong', 'down'],
      ['Uses', 'wrong', 'up'],
    ]);
  });

  it('wrong Rig at the same tier: Rig is wrong', () => {
    expect(states('blind-t4', 'stun-t4')[0]).toEqual(['Rig', 'wrong', undefined]);
  });

  it('the exact answer is correct everywhere', () => {
    expect(states('stun-t4', 'stun-t4').every(([, s]) => s === 'correct')).toBe(true);
  });

  it('formats cooldown in seconds', () => {
    expect(pool.evaluate('stun-t1', 'stun-t4')[2].text).toBe('60 s');
  });
});
