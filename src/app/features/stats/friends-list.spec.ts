import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, Profile } from '../../core/auth.service';
import { todaysPuzzle } from '../../core/puzzle-day';
import { FriendsService } from '../../data/friends.service';
import { FriendsList } from './friends-list';

function profile(id: string, username: string, streak: number): Profile {
  return {
    id,
    username,
    role: 'player',
    current_streak: streak,
    longest_streak: 7,
    perfect_streak: 1,
    last_solved_date: todaysPuzzle().date,
    last_perfect_date: null,
  };
}

describe('FriendsList', () => {
  async function setup(list: Profile[]) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: signal({ id: 'me' }) } },
        { provide: FriendsService, useValue: { changes: signal(0), list: async () => list } },
      ],
    });
    const fixture = TestBed.createComponent(FriendsList);
    await fixture.whenStable();
    return { el: fixture.nativeElement as HTMLElement, fixture };
  }

  it('says so when there are no friends', async () => {
    const { el } = await setup([]);
    expect(el.textContent).toContain('No friends yet.');
  });

  it('links each friend to their stats, described by their daily streaks', async () => {
    const { el } = await setup([profile('f1', 'alice', 3)]);
    const link = el.querySelector('a')!;
    expect(link.textContent).toBe('alice');
    expect(link.getAttribute('href')).toBe('/users/f1');
    const tip = el.querySelector(`#${link.getAttribute('aria-describedby')}`)!;
    expect(tip.getAttribute('role')).toBe('tooltip');
    expect(tip.textContent).toContain('Current: 3 days');
    expect(tip.textContent).toContain('Longest: 7 days');
    // No perfect day yet, so the perfect streak shows as 0.
    expect(tip.textContent).toContain('Perfect: 0 days');
  });

  it('hides the streaks with Escape', async () => {
    const { el, fixture } = await setup([profile('f1', 'alice', 3)]);
    el.querySelector('li')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(el.querySelector('.tip')!.classList).toContain('dismissed');
  });
});
