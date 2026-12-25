import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService, Profile } from '../../core/auth.service';
import { EndlessStatsService } from '../../data/endless-stats.service';
import { FriendsService } from '../../data/friends.service';
import { ResultsService } from '../../data/results.service';
import { UsersService } from '../../data/users.service';
import { UserStats } from './user-stats';

const ID = '11111111-1111-4111-8111-111111111111';
const alice: Profile = {
  id: ID,
  username: 'alice',
  role: 'player',
  current_streak: 0,
  longest_streak: 4,
  perfect_streak: 0,
  last_solved_date: null,
  last_perfect_date: null,
};

describe('UserStats', () => {
  async function setup(user: Profile | null) {
    const friends = { remove: vi.fn(async () => undefined) };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: signal({ id: 'me' }) } },
        { provide: UsersService, useValue: { get: async () => user } },
        { provide: ResultsService, useValue: { list: async () => [] } },
        { provide: EndlessStatsService, useValue: { list: async () => [] } },
        { provide: FriendsService, useValue: friends },
      ],
    });
    const fixture = TestBed.createComponent(UserStats);
    fixture.componentRef.setInput('id', ID);
    await fixture.whenStable();
    return { el: fixture.nativeElement as HTMLElement, fixture, friends };
  }

  it("shows a friend's daily and Endless stats", async () => {
    const { el } = await setup(alice);
    expect(el.querySelector('h1')?.textContent).toContain("alice's stats");
    const headings = [...el.querySelectorAll('h2')].map((h) => h.textContent);
    expect(headings).toEqual(['Daily puzzles', 'Endless']);
    expect(el.textContent).toContain('Longest streak');
  });

  it("explains when the player isn't a friend", async () => {
    const { el } = await setup(null);
    expect(el.textContent).toContain("You can only see the stats of players you've added");
    expect(el.querySelector('h1')?.textContent).toBe("Friend's stats");
  });

  it('removes the friend and goes back to My stats', async () => {
    const { el, fixture, friends } = await setup(alice);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    el.querySelector<HTMLButtonElement>('button.link-button')!.click();
    await fixture.whenStable();
    expect(friends.remove).toHaveBeenCalledWith('me', ID);
    expect(navigate).toHaveBeenCalledWith('/stats');
  });
});
