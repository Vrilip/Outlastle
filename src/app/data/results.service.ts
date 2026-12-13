import { inject, Service } from '@angular/core';
import { SUPABASE } from '../core/supabase.client';
import { ModeKey } from '../game/modes/mode';

export interface SavedResult {
  guesses: number;
  solved: boolean;
}

/** Postgres error code for a unique-key clash: this day and mode is already saved. */
const UNIQUE_VIOLATION = '23505';

/** Reads and saves rows of `game_results` for the logged-in user. */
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

  /** Saves a win. Saving the same day and mode twice is refused by the database, and treated as done. */
  async saveWin(userId: string, mode: ModeKey, puzzleDate: string, guesses: number): Promise<void> {
    const { error } = await this.db
      .from('game_results')
      .insert({ user_id: userId, mode, puzzle_date: puzzleDate, guesses, solved: true });
    if (error && error.code !== UNIQUE_VIOLATION) throw new Error(`Could not save your result: ${error.message}`);
  }
}
