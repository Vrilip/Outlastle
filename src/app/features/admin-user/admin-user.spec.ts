import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Profile } from '../../core/auth.service';
import { EndlessStatsService } from '../../data/endless-stats.service';
import { ResultsService } from '../../data/results.service';
import { UsersService } from '../../data/users.service';
import { ResultRow } from '../../game/stats';
import { AdminUser } from './admin-user';

const USER: Profile = {
  id: 'u1',
  username: 'Sam',
  role: 'player',
  current_streak: 3,
  longest_streak: 4,
  perfect_streak: 1,
  last_solved_date: null,
  last_perfect_date: null,
};

const RESULTS: ResultRow[] = [
  { mode: 'rig', puzzle_date: '2026-12-14', guesses: 5, solved: true },
  { mode: 'character', puzzle_date: '2026-12-15', guesses: 2, solved: true },
];

async function render(user: Profile | null) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: UsersService, useValue: { get: async () => user } },
      { provide: ResultsService, useValue: { list: async () => RESULTS } },
      {
        provide: EndlessStatsService,
        useValue: {
          list: async () => [
            { mode: 'map', rounds_solved: 4, total_guesses: 10, current_streak: 1, best_streak: 3 },
          ],
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(AdminUser);
  fixture.componentRef.setInput('id', 'u1');
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('AdminUser page', () => {
  it("shows the user's name, streaks and history, newest first", async () => {
    const el = await render(USER);
    expect(el.querySelector('h1')?.textContent).toBe('Sam');
    expect(el.textContent).toContain('Longest streak');
    const history = [...el.querySelectorAll('section:last-of-type tbody tr')].map((r) =>
      [...r.querySelectorAll('td')].map((td) => td.textContent?.trim()).join(' '),
    );
    expect(history).toEqual(['15.12.2026 Character 2', '14.12.2026 Rig 5']);
  });

  it('shows the charts of daily guesses', async () => {
    const el = await render(USER);
    const charts = el.querySelector('section[aria-labelledby="user-guesses-heading"]');
    expect(charts?.querySelectorAll('app-stats-chart')).toHaveLength(2);
  });

  it('shows the Endless stats in their own section', async () => {
    const el = await render(USER);
    const endless = el.querySelector('section[aria-labelledby="user-endless-heading"]');
    const map = [...(endless?.querySelectorAll('tbody tr') ?? [])].find((r) =>
      r.textContent?.includes('Trials map'),
    );
    expect([...(map?.querySelectorAll('td') ?? [])].map((td) => td.textContent?.trim())).toEqual([
      '4',
      '2.5',
      '3',
    ]);
  });

  it('says so when there is no such user', async () => {
    const el = await render(null);
    expect(el.querySelector('h1')?.textContent).toBe('User');
    expect(el.textContent).toContain('There is no user with this id.');
  });
});
