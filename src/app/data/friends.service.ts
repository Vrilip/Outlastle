import { inject, Service, signal } from '@angular/core';
import { Profile } from '../core/auth.service';
import { SUPABASE } from '../core/supabase.client';

/** A player found by the search box: just enough to show and add them. */
export interface UserMatch {
  id: string;
  username: string;
}

/** Postgres error code for a unique-key clash: this friend is already added. */
const UNIQUE_VIOLATION = '23505';

const FRIEND_COLUMNS =
  'id, username, role, current_streak, longest_streak, perfect_streak, last_solved_date, last_perfect_date';

/**
 * Searches players and keeps the logged-in player's friends list in the `friends`
 * table. Adding a friend is one-way: it lets you see their stats (RLS in schema.sql).
 */
@Service()
export class FriendsService {
  private readonly db = inject(SUPABASE);
  private readonly version = signal(0);

  /** Goes up after every add or remove, so lists that show friends know to reload. */
  readonly changes = this.version.asReadonly();

  /** Players whose username contains the text. Empty below 2 characters. */
  async search(query: string): Promise<UserMatch[]> {
    if (query.trim().length < 2) return [];
    const { data, error } = await this.db.rpc('search_users', { p_query: query });
    if (error) throw new Error(`Could not search for players: ${error.message}`);
    return (data ?? []) as UserMatch[];
  }

  /** The profiles of everyone the user has added, by username. */
  async list(userId: string): Promise<Profile[]> {
    const { data, error } = await this.db
      .from('friends')
      .select(`friend:profiles!friends_friend_id_fkey(${FRIEND_COLUMNS})`)
      .eq('user_id', userId)
      .overrideTypes<{ friend: Profile | null }[], { merge: false }>();
    if (error) throw new Error(`Could not load your friends: ${error.message}`);
    return data
      .map((row) => row.friend)
      .filter((friend): friend is Profile => friend !== null)
      .sort((a, b) => a.username.localeCompare(b.username));
  }

  /** Adds a friend for the user. Adding someone twice counts as done. */
  async add(userId: string, friendId: string): Promise<void> {
    const { error } = await this.db
      .from('friends')
      .insert({ user_id: userId, friend_id: friendId });
    if (error && error.code !== UNIQUE_VIOLATION)
      throw new Error(`Could not add the friend: ${error.message}`);
    this.version.update((v) => v + 1);
  }

  async remove(userId: string, friendId: string): Promise<void> {
    const { error } = await this.db
      .from('friends')
      .delete()
      .eq('user_id', userId)
      .eq('friend_id', friendId);
    if (error) throw new Error(`Could not remove the friend: ${error.message}`);
    this.version.update((v) => v + 1);
  }
}
