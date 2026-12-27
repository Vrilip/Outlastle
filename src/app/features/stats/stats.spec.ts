import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, Profile } from '../../core/auth.service';
import { DailySyncService } from '../../data/daily-sync.service';
import { EndlessStatsService } from '../../data/endless-stats.service';
import { FriendsService } from '../../data/friends.service';
import { ResultsService } from '../../data/results.service';
import { ResultRow } from '../../game/stats';
import { Stats } from './stats';

const win: ResultRow = { mode: 'map', puzzle_date: '2026-12-25', guesses: 7, solved: true };
const me = {
  id: 'u1',
  current_streak: 2,
  longest_streak: 6,
  perfect_streak: 0,
  last_solved_date: null,
  last_perfect_date: null,
} as Profile;

describe('Stats', () => {
  function setup(sync: () => Promise<void> = async () => undefined) {
    const profile = signal<Profile | null>(null);
    const refreshProfile = vi.fn(async () => undefined);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: signal({ id: 'u1' }),
            profile,
            profileError: signal(true),
            refreshProfile,
          },
        },
        { provide: DailySyncService, useValue: { sync } },
        { provide: ResultsService, useValue: { list: async () => [win] } },
        { provide: EndlessStatsService, useValue: { list: async () => [] } },
        { provide: FriendsService, useValue: { changes: signal(0), list: async () => [] } },
      ],
    });
    const fixture = TestBed.createComponent(Stats);
    return { fixture, el: fixture.nativeElement as HTMLElement, profile, refreshProfile };
  }

  const average = (el: HTMLElement) =>
    el.querySelector('app-mode-summary tbody tr:nth-child(2) td:nth-child(3)')?.textContent;

  it('still shows the daily results, with a retry, when the streaks cannot be loaded', async () => {
    const { fixture, el, profile, refreshProfile } = setup();
    await fixture.whenStable();
    expect(average(el)).toBe('7');
    expect(el.querySelector('.streaks')).toBeNull();

    refreshProfile.mockImplementation(async () => profile.set(me) as undefined);
    const alert = el.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain("Your streaks couldn't be loaded.");
    alert.querySelector('button')!.click();
    await fixture.whenStable();
    expect(el.querySelector('.streaks')?.textContent).toContain('6');
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });

  it('shows the saved results even if a win on this device cannot be saved', async () => {
    const { fixture, el } = setup(async () => {
      throw new Error('offline');
    });
    await fixture.whenStable();
    expect(average(el)).toBe('7');
  });
});
