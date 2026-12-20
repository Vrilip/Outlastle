import { inject, Service } from '@angular/core';
import { SUPABASE } from '../core/supabase.client';
import { EndlessStatRow } from '../game/endless';
import { isModeKey, ModeKey } from '../game/modes/mode';

const COLUMNS = 'mode, rounds_solved, total_guesses, current_streak, best_streak';

/**
 * Reads `endless_stats` and records finished Endless rounds through the
 * `record_endless_round` database function. RLS limits players to their own
 * rows; admins can read anyone's. Guests aren't saved (see EndlessStorageService).
 */
@Service()
export class EndlessStatsService {
  private readonly db = inject(SUPABASE);

  /** A user's Endless stats, one row per mode they've played. */
  async list(userId: string): Promise<EndlessStatRow[]> {
    const { data, error } = await this.db
      .from('endless_stats')
      .select(COLUMNS)
      .eq('user_id', userId)
      .overrideTypes<(Omit<EndlessStatRow, 'mode'> & { mode: string })[], { merge: false }>();
    if (error) throw new Error(`Could not load the Endless stats: ${error.message}`);
    return data.filter((row): row is EndlessStatRow => isModeKey(row.mode));
  }

  /** A user's Endless stats for one mode, or null if they haven't finished a round in it. */
  async get(userId: string, mode: ModeKey): Promise<EndlessStatRow | null> {
    const { data, error } = await this.db
      .from('endless_stats')
      .select(COLUMNS)
      .eq('user_id', userId)
      .eq('mode', mode)
      .maybeSingle<EndlessStatRow>();
    if (error) throw new Error(`Could not load your Endless streak: ${error.message}`);
    return data;
  }

  /**
   * Records a finished round for the logged-in player: solved, or given up
   * (`solved` false). Returns their new row for the mode.
   */
  async record(mode: ModeKey, guesses: number, solved: boolean): Promise<EndlessStatRow> {
    const { data, error } = await this.db
      .rpc('record_endless_round', { p_mode: mode, p_guesses: guesses, p_solved: solved })
      .single<EndlessStatRow>();
    if (error) throw new Error(`Could not save this round: ${error.message}`);
    return data;
  }
}
