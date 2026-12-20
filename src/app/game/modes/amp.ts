import { GameItem } from '../attribute-types';
import { ModeConfig } from './mode';

export interface Amp extends GameItem {
  /** Tool, Skill, Medicine or Gadget. */
  category: string;
  unlockLevel: number;
  /** Does it have an effect in the Invasion game mode? */
  invasionEffect: 'Yes' | 'No';
  effectType: string;
}

export const ampMode: ModeConfig<Amp> = {
  key: 'amp',
  seed: 0x0c4a2a04,
  hintKey: 'category',
  nameLabel: 'Amp',
  attrs: [
    { key: 'category', label: 'Category', type: 'exact' },
    { key: 'unlockLevel', label: 'Unlock level', type: 'numeric' },
    { key: 'invasionEffect', label: 'Invasion effect', type: 'exact' },
    { key: 'effectType', label: 'Effect type', type: 'exact' },
  ],
};
