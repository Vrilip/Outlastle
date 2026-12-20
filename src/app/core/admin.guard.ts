import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * For /admin pages: guests go to /login (and back afterwards), players go home.
 * This only hides the pages. The real check is RLS: is_admin() in schema.sql.
 */
export const adminGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready;
  if (!auth.isLoggedIn())
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  // The profile loads after the session, so on a fresh page load it may not be here yet.
  if (auth.profile()?.id !== auth.user()?.id) await auth.refreshProfile();
  return auth.profile()?.role === 'admin' || router.createUrlTree(['/']);
};
