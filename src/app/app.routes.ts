import { Routes } from '@angular/router';
import { adminGuard } from './core/admin.guard';
import { authGuard } from './core/auth.guard';
import { guestGuard } from './core/guest.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Outlastle',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'play/:mode',
    title: 'Play · Outlastle',
    loadComponent: () => import('./features/play/play').then((m) => m.Play),
  },
  {
    path: 'endless/:mode',
    title: 'Endless · Outlastle',
    loadComponent: () => import('./features/endless/endless').then((m) => m.Endless),
  },
  {
    path: 'login',
    title: 'Log in · Outlastle',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'Register · Outlastle',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register').then((m) => m.Register),
  },
  {
    path: 'stats',
    title: 'My stats · Outlastle',
    canActivate: [authGuard],
    loadComponent: () => import('./features/stats/stats').then((m) => m.Stats),
  },
  {
    path: 'users/:id',
    title: 'Friend · Outlastle',
    canActivate: [authGuard],
    loadComponent: () => import('./features/user-stats/user-stats').then((m) => m.UserStats),
  },
  {
    path: 'admin',
    title: 'Admin · Outlastle',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin/admin').then((m) => m.Admin),
  },
  {
    path: 'admin/users/:id',
    title: 'User · Outlastle',
    canActivate: [adminGuard],
    loadComponent: () => import('./features/admin-user/admin-user').then((m) => m.AdminUser),
  },
  {
    path: '**',
    title: 'Not found · Outlastle',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
