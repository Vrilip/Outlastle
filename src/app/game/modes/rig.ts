import { GameItem } from '../attribute-types';
import { compareNumberLists, compareRig, formatNumberList } from '../compare';
import { ModeConfig } from './mode';

/** One possible Rig answer: a Rig at one upgrade tier. Each Rig gives 8 of these. */
export interface RigOption extends GameItem {
  rigId: string;
  rigName: string;
  tier: number;
  upgradeName: string;
  /** One or two numbers, e.g. Barricade's [cooldown, install time]. */
  cooldownSeconds: readonly number[];
  uses: number;
  /** One or two numbers, e.g. Blind's [smoke range, trigger range]. */
  rangeM: readonly number[];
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
    {
      key: 'cooldownSeconds',
      label: 'Cooldown',
      type: 'numeric',
      format: (v) => formatNumberList(v as readonly number[], 's'),
      compare: (g, a) => compareNumberLists(g.cooldownSeconds, a.cooldownSeconds),
    },
    { key: 'uses', label: 'Uses', type: 'numeric' },
    {
      key: 'rangeM',
      label: 'Range',
      type: 'numeric',
      format: (v) => formatNumberList(v as readonly number[], 'm'),
      compare: (g, a) => compareNumberLists(g.rangeM, a.rangeM),
    },
  ],
};
