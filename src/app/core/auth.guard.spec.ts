import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { fakeSupabase } from '../../testing/fake-supabase';
import { authGuard } from './auth.guard';
import { SUPABASE } from './supabase.client';

function runGuard(session: { user: { id: string } } | null) {
  TestBed.configureTestingModule({
    providers: [{ provide: SUPABASE, useValue: fakeSupabase(session) }],
  });
  const state = { url: '/stats' } as RouterStateSnapshot;
  return TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, state));
}

describe('authGuard', () => {
  it('sends a logged-out user to /login with a return URL', async () => {
    const result = await runGuard(null);
    const router = TestBed.inject(Router);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fstats');
  });

  it('lets a logged-in user through', async () => {
    expect(await runGuard({ user: { id: 'u1' } })).toBe(true);
  });
});
