import { GameItem } from '../attribute-types';
import { ModeConfig } from './mode';

export interface Character extends GameItem {
  /** Every group the character belongs to, e.g. ['Ex-Pop']. */
  affiliation: readonly string[];
  gameOrigin: string;
  gender: string;
  /** Every career the character has, e.g. ['Reagent']. */
  career: readonly string[];
}

export const characterMode: ModeConfig<Character> = {
  key: 'character',
  seed: 0x0c4a2a01,
  hintKey: 'gameOrigin',
  nameLabel: 'Character',
  attrs: [
    // Lists: all the same → correct; at least one shared → partial; none shared → wrong.
    { key: 'affiliation', label: 'Affiliation', type: 'partial' },
    { key: 'gameOrigin', label: 'Game origin', type: 'exact' },
    { key: 'gender', label: 'Gender', type: 'exact' },
    { key: 'career', label: 'Career', type: 'partial' },
  ],
};
