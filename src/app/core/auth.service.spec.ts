import { TestBed } from '@angular/core/testing';
import { fakeSupabase } from '../../testing/fake-supabase';
import { AuthService, friendlyAuthError } from './auth.service';
import { SUPABASE } from './supabase.client';

describe('AuthService', () => {
  it('starts logged out when no session is stored', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: SUPABASE, useValue: fakeSupabase() }],
    });
    const auth = TestBed.inject(AuthService);
    await auth.ready;
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('picks up a stored session', async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: SUPABASE, useValue: fakeSupabase({ user: { id: 'u1' } }) }],
    });
    const auth = TestBed.inject(AuthService);
    await auth.ready;
    expect(auth.user()?.id).toBe('u1');
  });

  it('says when the profile cannot be read, and clears that once it can', async () => {
    let error: object | null = { message: 'offline' };
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => ({ data: error ? null : { id: 'u1' }, error }),
    };
    const db = { ...fakeSupabase({ user: { id: 'u1' } }), from: () => query };
    TestBed.configureTestingModule({ providers: [{ provide: SUPABASE, useValue: db }] });
    const auth = TestBed.inject(AuthService);
    await auth.ready;
    await auth.refreshProfile();
    expect(auth.profileError()).toBe(true);
    error = null;
    await auth.refreshProfile();
    expect(auth.profileError()).toBe(false);
    expect(auth.profile()?.id).toBe('u1');
  });
});

describe('AuthService, while the session changes', () => {
  type Reply = { data: object | null; error: object | null };

  /** A client whose session events and profile replies the test controls. */
  function setup(reply: () => Promise<Reply>) {
    let send: (event: string, session: object | null) => void = () => undefined;
    const query = { select: () => query, eq: () => query, maybeSingle: reply };
    const db = {
      auth: {
        getSession: async () => ({ data: { session: { user: { id: 'u1' } } }, error: null }),
        onAuthStateChange: (callback: typeof send) => (send = callback),
        signOut: async () => ({ error: null }),
      },
      from: () => query,
    };
    TestBed.configureTestingModule({ providers: [{ provide: SUPABASE, useValue: db }] });
    const auth = TestBed.inject(AuthService);
    const event = async (session: object | null) => {
      send('SIGNED_IN', session);
      await new Promise((resolve) => setTimeout(resolve));
    };
    return { auth, event };
  }

  it('keeps the same user when Supabase sends the session again, as on every tab switch', async () => {
    const { auth, event } = setup(async () => ({ data: { id: 'u1' }, error: null }));
    await auth.ready;
    const before = auth.user();
    await event({ user: { id: 'u1' } });
    expect(auth.user()).toBe(before);
    await event({ user: { id: 'u2' } });
    expect(auth.user()?.id).toBe('u2');
  });

  it('ignores a profile that arrives after logging out', async () => {
    let finish!: (reply: Reply) => void;
    const { auth } = setup(() => new Promise((resolve) => (finish = resolve)));
    await auth.ready;
    await auth.signOut();
    finish({ data: { id: 'u1', role: 'admin' }, error: null });
    await new Promise((resolve) => setTimeout(resolve));
    expect(auth.profile()).toBeNull();
  });

  it('keeps the profile when reading it again fails', async () => {
    let reply: Reply = { data: { id: 'u1' }, error: null };
    const { auth } = setup(async () => reply);
    await auth.ready;
    await auth.refreshProfile();
    reply = { data: null, error: { message: 'offline' } };
    await auth.refreshProfile();
    expect(auth.profile()?.id).toBe('u1');
    expect(auth.profileError()).toBe(true);
  });

  it('drops the old profile as soon as another account logs in', async () => {
    let reply = async (): Promise<Reply> => ({ data: { id: 'u1' }, error: null });
    const { auth, event } = setup(() => reply());
    await auth.ready;
    await auth.refreshProfile();
    reply = () => new Promise(() => undefined);
    await event({ user: { id: 'u2' } });
    expect(auth.profile()).toBeNull();
  });

  it('gives games played as a guest to the account that logs in', async () => {
    localStorage.clear();
    localStorage.setItem('outlastle:2026-12-20:rig', '["a"]');
    const { auth } = setup(async () => ({ data: null, error: null }));
    await auth.ready;
    expect(localStorage.getItem('outlastle:2026-12-20:rig:u1')).toBe('["a"]');
    localStorage.clear();
  });
});

describe('friendlyAuthError', () => {
  it('explains a taken username', () => {
    expect(friendlyAuthError('Database error saving new user')).toBe(
      'That username is already taken.',
    );
  });

  it.each(['Failed to fetch', 'NetworkError when attempting to fetch resource.', 'Load failed'])(
    'explains being offline: %s',
    (message) => {
      expect(friendlyAuthError(message)).toBe(
        'Could not connect. Check your connection and try again.',
      );
    },
  );

  it('passes unknown messages through', () => {
    expect(friendlyAuthError('Something else')).toBe('Something else');
  });
});
