import { GameItem } from '../attribute-types';
import { compareRig } from '../compare';
import { ModeConfig } from './mode';

/** One possible Rig answer: a Rig at one upgrade tier. Each Rig gives 8 of these. */
export interface RigOption extends GameItem {
  rigId: string;
  rigName: string;
  tier: number;
  upgradeName: string;
  cooldownSeconds: number;
  uses: number;
}

export function rigOptionId(rigId: string, tier: number): string {
  return `${rigId}-t${tier}`;
}

export function rigOptionName(rigName: string, tier: number, upgradeName: string): string {
  return `${rigName}, Tier ${tier}: ${upgradeName}`;
}

export const rigMode: ModeConfig<RigOption> = {
  key: 'rig',
  seed: 0x0c4a2a03,
  nameLabel: 'Rig upgrade',
  attrs: [
    { key: 'rigName', label: 'Rig', type: 'exact', compare: compareRig },
    { key: 'tier', label: 'Tier', type: 'numeric' },
    { key: 'cooldownSeconds', label: 'Cooldown', type: 'numeric', format: (v) => `${v} s` },
    { key: 'uses', label: 'Uses', type: 'numeric' },
  ],
};
