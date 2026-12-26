import { computed, inject, Service, signal } from '@angular/core';
import { Session } from '@supabase/supabase-js';
import { GuessStorageService } from '../data/guess-storage.service';
import { isConnectionError } from './connection-error';
import { SUPABASE } from './supabase.client';

/** A row of the `profiles` table. */
export interface Profile {
  id: string;
  username: string;
  role: 'player' | 'admin';
  current_streak: number;
  longest_streak: number;
  perfect_streak: number;
  last_solved_date: string | null;
  last_perfect_date: string | null;
  /** When the account was made (ISO timestamp). */
  created_at?: string;
}

/** Sign-up, log-in and log-out, with the current user and profile as signals. */
@Service()
export class AuthService {
  private readonly db = inject(SUPABASE);
  private readonly guesses = inject(GuessStorageService);
  private readonly session = signal<Session | null>(null);
  private readonly profileState = signal<Profile | null>(null);
  private readonly profileErrorState = signal(false);

  /**
   * Supabase sends the session again on every tab switch and token refresh. Comparing
   * by id keeps the same user object, so pages don't reload their data each time.
   */
  readonly user = computed(() => this.session()?.user ?? null, {
    equal: (a, b) => a?.id === b?.id,
  });
  readonly profile = this.profileState.asReadonly();
  /** True when the profile couldn't be read, so pages can offer to try again. */
  readonly profileError = this.profileErrorState.asReadonly();
  readonly isLoggedIn = computed(() => this.user() !== null);

  /** Resolves once the session saved in the browser has been read. Guards wait for it. */
  readonly ready: Promise<void>;

  constructor() {
    this.ready = this.db.auth.getSession().then(({ data }) => this.setSession(data.session));
    this.db.auth.onAuthStateChange((_event, session) => {
      // Supabase warns against calling its own API inside this callback,
      // so the update (which may load the profile) runs on the next tick.
      setTimeout(() => this.setSession(session));
    });
  }

  /** Returns whether the user still has to confirm their email before logging in. */
  async signUp(
    email: string,
    password: string,
    username: string,
  ): Promise<{ needsConfirmation: boolean }> {
    const { data, error } = await this.db.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) throw new Error(friendlyAuthError(error.message));
    this.setSession(data.session);
    return { needsConfirmation: data.session === null };
  }

  async signIn(email: string, password: string): Promise<void> {
    const { data, error } = await this.db.auth.signInWithPassword({ email, password });
    if (error) throw new Error(friendlyAuthError(error.message));
    this.setSession(data.session);
  }

  async signOut(): Promise<void> {
    const { error } = await this.db.auth.signOut();
    if (error) throw new Error(error.message);
    this.setSession(null);
  }

  /** Reads the profile again, e.g. after a win, when the streak trigger has changed it. */
  async refreshProfile(): Promise<void> {
    await this.loadProfile(this.user()?.id);
  }

  private setSession(session: Session | null): void {
    const previousId = this.user()?.id;
    const id = session?.user.id;
    // Before the user changes, so the pages that react to it find the claimed games.
    if (id && id !== previousId) this.guesses.claimGuestGames(id);
    this.session.set(session);
    if (id !== previousId) {
      this.profileState.set(null);
      void this.loadProfile(id);
    }
  }

  private async loadProfile(id: string | undefined): Promise<void> {
    if (!id) {
      this.profileErrorState.set(false);
      this.profileState.set(null);
      return;
    }
    const { data, error } = await this.db
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle<Profile>();
    // The player may have logged out, or switched account, while this was loading.
    if (this.user()?.id !== id) return;
    this.profileErrorState.set(error !== null);
    // After an error, keep the profile we already have.
    if (!error) this.profileState.set(data);
  }
}

/** Turns Supabase's error messages into ones a player can act on. */
export function friendlyAuthError(message: string): string {
  if (isConnectionError(message)) return 'Could not connect. Check your connection and try again.';
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.';
  if (/already registered/i.test(message)) return 'An account with that email already exists.';
  if (/email not confirmed/i.test(message))
    return 'Confirm your email first: check your inbox for the link.';
  // The new-user trigger fails when the username is already taken (unique constraint).
  if (/database error saving new user/i.test(message)) return 'That username is already taken.';
  return message;
}
