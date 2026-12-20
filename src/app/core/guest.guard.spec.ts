import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { fakeSupabase } from '../../testing/fake-supabase';
import { guestGuard } from './guest.guard';
import { SUPABASE } from './supabase.client';

function runGuard(session: { user: { id: string } } | null) {
  TestBed.configureTestingModule({
    providers: [{ provide: SUPABASE, useValue: fakeSupabase(session) }],
  });
  return TestBed.runInInjectionContext(() =>
    guestGuard({} as ActivatedRouteSnapshot, { url: '/login' } as RouterStateSnapshot),
  );
}

describe('guestGuard', () => {
  it('sends a logged-in user home', async () => {
    const result = await runGuard({ user: { id: 'u1' } });
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/');
  });

  it('lets a guest through', async () => {
    expect(await runGuard(null)).toBe(true);
  });
});
