import { adminGuard } from './core/admin.guard';
import { authGuard } from './core/auth.guard';
import { guestGuard } from './core/guest.guard';
import { routes } from './app.routes';

describe('routes', () => {
  // The guards have their own specs; this checks they are really used.
  it.each([
    ['login', guestGuard],
    ['register', guestGuard],
    ['stats', authGuard],
    ['users/:id', authGuard],
    ['admin', adminGuard],
    ['admin/users/:id', adminGuard],
  ])('/%s is guarded', (path, guard) => {
    expect(routes.find((route) => route.path === path)?.canActivate).toEqual([guard]);
  });
});
