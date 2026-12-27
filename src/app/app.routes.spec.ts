import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { adminGuard } from './core/admin.guard';
import { authGuard } from './core/auth.guard';
import { guestGuard } from './core/guest.guard';
import { routes } from './app.routes';

@Component({ template: '' })
class Blank {}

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

  it('gives every mode its own page title, also when switching between modes', async () => {
    const pages = routes
      .filter((route) => route.path?.endsWith('/:mode'))
      .map(({ path, title }) => ({ path, title, component: Blank }));
    TestBed.configureTestingModule({ providers: [provideRouter(pages)] });
    const harness = await RouterTestingHarness.create();
    const titles: string[] = [];
    for (const url of ['/play/rig', '/play/map', '/endless/map', '/play/nope']) {
      await harness.navigateByUrl(url);
      titles.push(TestBed.inject(Title).getTitle());
    }
    expect(titles).toEqual([
      'Daily Rig · Outlastle',
      'Daily Trials map · Outlastle',
      'Endless Trials map · Outlastle',
      'Unknown mode · Outlastle',
    ]);
  });
});
