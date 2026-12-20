import { inject, Service } from '@angular/core';
import { SUPABASE } from '../core/supabase.client';
import { parseNumberList } from '../game/compare';
import { Amp, ampMode } from '../game/modes/amp';
import { Character, characterMode } from '../game/modes/character';
import { mapMode, TrialMap } from '../game/modes/map';
import { buildPool, LoadedPool, ModeKey } from '../game/modes/mode';
import { parseDuration, RigOption, rigMode, rigOptionId, rigOptionName } from '../game/modes/rig';

interface CharacterRow {
  id: string;
  added_on: string;
  name: string;
  affiliation: string[];
  game_origin: string;
  gender: string;
  career: string[];
}

interface MapRow {
  id: string;
  added_on: string;
  name: string;
  environment: string;
  prime_asset: string | null;
  objectives: number;
  release_season: string;
  type: string;
}

interface AmpRow {
  id: string;
  added_on: string;
  name: string;
  category: string;
  unlock_level: number;
  has_invasion_effect: boolean;
  effect_type: string;
}

interface RigTierRow {
  rig_id: string;
  added_on: string;
  tier: number;
  upgrade_name: string;
  /** One number, or two as 'a, b' (Barricade: 'cooldown, install time'). */
  cooldown_seconds: string;
  uses: number;
  /** One number, or two as 'a, b' (Blind: 'smoke range, trigger range'). */
  range_m: string;
  /** One number or 'Unlimited' (Jammer: its hack speed). */
  duration_seconds: string | null;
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
        return buildPool(mapMode, await this.maps());
      case 'amp':
        return buildPool(ampMode, await this.amps());
    }
  }

  private async characters(): Promise<Character[]> {
    const { data, error } = await this.db
      .from('characters')
      .select('id, name, affiliation, game_origin, gender, career, added_on')
      .overrideTypes<CharacterRow[], { merge: false }>();
    if (error) throw new Error(`Could not load characters: ${error.message}`);
    return data.map((row) => ({
      id: row.id,
      name: row.name,
      affiliation: row.affiliation,
      gameOrigin: row.game_origin,
      gender: row.gender,
      career: row.career,
      addedOn: row.added_on,
    }));
  }

  private async maps(): Promise<TrialMap[]> {
    const { data, error } = await this.db
      .from('maps')
      .select('id, name, environment, prime_asset, objectives, release_season, type, added_on')
      .overrideTypes<MapRow[], { merge: false }>();
    if (error) throw new Error(`Could not load maps: ${error.message}`);
    return data.map((row) => ({
      id: row.id,
      name: row.name,
      environment: row.environment,
      primeAsset: row.prime_asset,
      objectives: row.objectives,
      releaseSeason: row.release_season,
      type: row.type,
      addedOn: row.added_on,
    }));
  }

  private async amps(): Promise<Amp[]> {
    const { data, error } = await this.db
      .from('amps')
      .select('id, name, category, unlock_level, has_invasion_effect, effect_type, added_on')
      .overrideTypes<AmpRow[], { merge: false }>();
    if (error) throw new Error(`Could not load Amps: ${error.message}`);
    return data.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      unlockLevel: row.unlock_level,
      invasionEffect: row.has_invasion_effect ? 'Yes' : 'No',
      effectType: row.effect_type,
      addedOn: row.added_on,
    }));
  }

  /** Every (Rig, tier) pair, flattened into one guessable option each. */
  private async rigOptions(): Promise<RigOption[]> {
    const { data, error } = await this.db
      .from('rig_tiers')
      .select(
        'rig_id, tier, upgrade_name, cooldown_seconds, uses, range_m, duration_seconds, added_on, rigs ( name )',
      )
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
        durationSeconds: parseDuration(row.duration_seconds),
        addedOn: row.added_on,
      };
    });
  }
}
