import { GameItem } from '../attribute-types';
import { ModeConfig } from './mode';

export interface Character extends GameItem {
  role: string;
  affiliation: string;
  games: readonly string[];
  firstAppearance: string;
}

/**
 * The games, oldest release first. `games` and `firstAppearance` in the
 * characters table must use exactly these names, or the arrows won't work.
 */
export const GAME_ORDER = ['Outlast', 'Outlast: Whistleblower', 'Outlast 2', 'The Outlast Trials'] as const;

export const characterMode: ModeConfig<Character> = {
  key: 'character',
  seed: 0x0c4a2a01,
  nameLabel: 'Character',
  attrs: [
    { key: 'role', label: 'Role', type: 'exact' },
    { key: 'affiliation', label: 'Affiliation', type: 'exact' },
    { key: 'games', label: 'Games', type: 'partial' },
    { key: 'firstAppearance', label: 'First appearance', type: 'ordered', order: GAME_ORDER },
  ],
};
