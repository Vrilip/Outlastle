import { inject, Service } from '@angular/core';
import { Profile } from '../core/auth.service';
import { SUPABASE } from '../core/supabase.client';

const PROFILE_COLUMNS =
  'id, username, role, current_streak, longest_streak, perfect_streak, last_solved_date, last_perfect_date, created_at';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Reads other users' profiles, for the admin pages and friends' stats. RLS returns
 * every row to an admin; a player gets their own row and their friends' rows only.
 */
@Service()
export class UsersService {
  private readonly db = inject(SUPABASE);

  /** Every profile, by username. */
  async list(): Promise<Profile[]> {
    const { data, error } = await this.db
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .order('username')
      .overrideTypes<Profile[], { merge: false }>();
    if (error) throw new Error(`Could not load users: ${error.message}`);
    return data;
  }

  /** One profile, or null if there is no user with that id (or it isn't a valid id). */
  async get(id: string): Promise<Profile | null> {
    if (!UUID.test(id)) return null;
    const { data, error } = await this.db
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', id)
      .maybeSingle<Profile>();
    if (error) throw new Error(`Could not load the user: ${error.message}`);
    return data;
  }
}

/** Profiles whose username contains the search text, ignoring case and surrounding spaces. */
export function filterUsers(users: readonly Profile[], search: string): Profile[] {
  const needle = search.trim().toLowerCase();
  return users.filter((u) => u.username.toLowerCase().includes(needle));
}
