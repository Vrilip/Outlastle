import { inject, Service } from '@angular/core';
import { SUPABASE } from '../core/supabase.client';
import { Character, characterMode } from '../game/modes/character';
import { parseNumberList } from '../game/compare';
import { buildPool, LoadedPool, ModeKey } from '../game/modes/mode';
import { RigOption, rigMode, rigOptionId, rigOptionName } from '../game/modes/rig';

interface CharacterRow {
  id: string;
  name: string;
  role: string;
  affiliation: string;
  games: string[];
  first_appearance: string;
}

interface RigTierRow {
  rig_id: string;
  tier: number;
  upgrade_name: string;
  /** One number, or two as 'a, b' (Barricade: 'cooldown, install time'). */
  cooldown_seconds: string;
  uses: number;
  /** One number, or two as 'a, b' (Blind: 'smoke range, trigger range'). */
  range_m: string;
  rigs: { name: string } | null;
}

/** Loads each mode's answer pool from the dataset tables. */
@Service()
export class DatasetService {
  private readonly db = inject(SUPABASE);

  async loadPool(mode: ModeKey): Promise<LoadedPool> {
    switch (mode) {
      case 'character':
        return buildPool(characterMode, await this.characters());
      case 'rig':
        return buildPool(rigMode, await this.rigOptions());
      case 'map':
      case 'amp':
        throw new Error(`The ${mode} mode isn't built yet.`);
    }
  }

  private async characters(): Promise<Character[]> {
    const { data, error } = await this.db
      .from('characters')
      .select('id, name, role, affiliation, games, first_appearance')
      .overrideTypes<CharacterRow[], { merge: false }>();
    if (error) throw new Error(`Could not load characters: ${error.message}`);
    return data.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      affiliation: row.affiliation,
      games: row.games,
      firstAppearance: row.first_appearance,
    }));
  }

  /** Every (Rig, tier) pair, flattened into one guessable option each. */
  private async rigOptions(): Promise<RigOption[]> {
    const { data, error } = await this.db
      .from('rig_tiers')
      .select('rig_id, tier, upgrade_name, cooldown_seconds, uses, range_m, rigs ( name )')
      .overrideTypes<RigTierRow[], { merge: false }>();
    if (error) throw new Error(`Could not load Rigs: ${error.message}`);
    return data.map((row) => {
      const rigName = row.rigs?.name ?? row.rig_id;
      return {
        id: rigOptionId(row.rig_id, row.tier),
        name: rigOptionName(rigName, row.tier, row.upgrade_name),
        rigId: row.rig_id,
        rigName,
        tier: row.tier,
        upgradeName: row.upgrade_name,
        cooldownSeconds: parseNumberList(row.cooldown_seconds),
        uses: row.uses,
        rangeM: parseNumberList(row.range_m),
      };
    });
  }
}
