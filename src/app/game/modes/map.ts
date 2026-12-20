import { GameItem, Verdict } from '../attribute-types';
import { ModeConfig } from './mode';

export interface TrialMap extends GameItem {
  environment: string;
  primeAsset: string | null;
  objectives: number;
  /** 'Full Release', 'Season N' or 'Season N.M' (the Mth update during season N). */
  releaseSeason: string;
  /** 'TRIAL' or 'MK-CHALLENGE'. */
  type: string;
}

/**
 * Where a release season falls in time. Season 0 (beta and early access) comes first,
 * then Full Release, then Season 1, Season 1.1, Season 1.2, Season 2 and so on.
 * Null for a label it doesn't know.
 */
export function seasonRank(season: string): number | null {
  if (season === 'Full Release') return 0.5;
  const match = /^Season (\d+)(?:\.(\d+))?$/.exec(season);
  return match ? Number(match[1]) + Number(match[2] ?? 0) / 100 : null;
}

/** Equal → correct, else wrong with an arrow: up means the answer was released later. */
export function compareSeasons(guess: string, answer: string): Verdict {
  if (guess === answer) return { state: 'correct' };
  const g = seasonRank(guess);
  const a = seasonRank(answer);
  if (g === null || a === null) return { state: 'wrong' };
  return { state: 'wrong', arrow: a > g ? 'up' : 'down' };
}

export const mapMode: ModeConfig<TrialMap> = {
  key: 'map',
  seed: 0x0c4a2a02,
  hintKey: 'environment',
  nameLabel: 'Trials map',
  attrs: [
    { key: 'environment', label: 'Environment', type: 'exact' },
    { key: 'primeAsset', label: 'Prime Asset', type: 'exact' },
    { key: 'objectives', label: 'Objectives', type: 'numeric' },
    {
      key: 'releaseSeason',
      label: 'Release season',
      type: 'ordered',
      compare: (g, a) => compareSeasons(g.releaseSeason, a.releaseSeason),
    },
    { key: 'type', label: 'Type', type: 'exact' },
  ],
};
