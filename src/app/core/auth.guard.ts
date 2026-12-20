import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Lets logged-in users through; sends everyone else to /login and back afterwards. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.ready;
  return (
    auth.isLoggedIn() || router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } })
  );
};
