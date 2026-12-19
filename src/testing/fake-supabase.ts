import { SupabaseClient } from '@supabase/supabase-js';

/**
 * A stand-in for the Supabase client in unit tests: no session, no network.
 * Pass `session` to pretend a user is logged in, and `profile` for the row
 * a `.maybeSingle()` query returns (their profile).
 */
export function fakeSupabase(session: { user: { id: string } } | null = null, profile: object | null = null): SupabaseClient {
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => ({ data: profile, error: null }),
  };
  const fake = {
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
    },
    from: () => query,
  };
  return fake as unknown as SupabaseClient;
}
