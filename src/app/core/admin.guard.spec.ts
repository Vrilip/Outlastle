import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { fakeSupabase } from '../../testing/fake-supabase';
import { adminGuard } from './admin.guard';
import { SUPABASE } from './supabase.client';

function runGuard(
  session: { user: { id: string } } | null,
  profile: { id: string; role: string } | null = null,
) {
  TestBed.configureTestingModule({
    providers: [{ provide: SUPABASE, useValue: fakeSupabase(session, profile) }],
  });
  const state = { url: '/admin' } as RouterStateSnapshot;
  return TestBed.runInInjectionContext(() => adminGuard({} as ActivatedRouteSnapshot, state));
}

const url = (result: unknown) => TestBed.inject(Router).serializeUrl(result as UrlTree);

describe('adminGuard', () => {
  it('sends a guest to /login with a return URL', async () => {
    expect(url(await runGuard(null))).toBe('/login?returnUrl=%2Fadmin');
  });

  it('sends a player home', async () => {
    expect(url(await runGuard({ user: { id: 'u1' } }, { id: 'u1', role: 'player' }))).toBe('/');
  });

  it('lets an admin through', async () => {
    expect(await runGuard({ user: { id: 'u1' } }, { id: 'u1', role: 'admin' })).toBe(true);
  });

  it('sends a user home when their profile cannot be read', async () => {
    expect(url(await runGuard({ user: { id: 'u1' } }, null))).toBe('/');
  });
});
