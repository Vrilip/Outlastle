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

describe('friendlyAuthError', () => {
  it('explains a taken username', () => {
    expect(friendlyAuthError('Database error saving new user')).toBe(
      'That username is already taken.',
    );
  });

  it('passes unknown messages through', () => {
    expect(friendlyAuthError('Something else')).toBe('Something else');
  });
});
