import { inject, Service } from '@angular/core';
import { isConnectionError } from '../core/connection-error';
import { SUPABASE } from '../core/supabase.client';
import { isModeKey, ModeKey } from '../game/modes/mode';
import { ResultRow } from '../game/stats';

export interface SavedResult {
  guesses: number;
  solved: boolean;
}

/** Postgres error code for a unique-key clash: this day and mode is already saved. */
const UNIQUE_VIOLATION = '23505';

/**
 * Reads and saves rows of `game_results`. RLS limits players to their own rows;
 * admins can also read anyone's (for /admin/users/:id).
 */
@Service()
export class ResultsService {
  private readonly db = inject(SUPABASE);

  /** The user's saved result for one day and mode, or null if they haven't finished it. */
  async find(userId: string, mode: ModeKey, puzzleDate: string): Promise<SavedResult | null> {
    const { data, error } = await this.db
      .from('game_results')
      .select('guesses, solved')
      .eq('user_id', userId)
      .eq('mode', mode)
      .eq('puzzle_date', puzzleDate)
      .maybeSingle<SavedResult>();
    if (error) throw new Error(`Could not check today's result: ${error.message}`);
    return data;
  }

  /** A user's saved results, oldest first. Pass `puzzleDate` for one day only. */
  async list(userId: string, puzzleDate?: string): Promise<ResultRow[]> {
    let query = this.db
      .from('game_results')
      .select('mode, puzzle_date, guesses, solved')
      .eq('user_id', userId);
    if (puzzleDate) query = query.eq('puzzle_date', puzzleDate);
    const { data, error } = await query
      .order('puzzle_date', { ascending: true })
      .overrideTypes<
        { mode: string; puzzle_date: string; guesses: number; solved: boolean }[],
        { merge: false }
      >();
    if (error) throw new Error(`Could not load the results: ${error.message}`);
    return data.filter((row): row is ResultRow => isModeKey(row.mode));
  }

  /** Saves a win. Saving the same day and mode twice is refused by the database, and treated as done. */
  async saveWin(userId: string, mode: ModeKey, puzzleDate: string, guesses: number): Promise<void> {
    const { error } = await this.db
      .from('game_results')
      .insert({ user_id: userId, mode, puzzle_date: puzzleDate, guesses, solved: true });
    if (!error || error.code === UNIQUE_VIOLATION) return;
    throw new Error(
      isConnectionError(error.message)
        ? 'Could not save your result. Check your connection and try again.'
        : `Could not save your result: ${error.message}`,
    );
  }
}
