import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { DailySyncService } from '../../data/daily-sync.service';
import { ResultsService } from '../../data/results.service';
import { ResultRow } from '../../game/stats';
import { Home } from './home';

describe('Home', () => {
  beforeEach(() => localStorage.clear());

  function setup(list: () => Promise<ResultRow[]>, user: { id: string } | null = { id: 'u1' }) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: signal(user),
            isLoggedIn: signal(user !== null),
            profile: signal(null),
            profileError: signal(false),
          },
        },
        { provide: ResultsService, useValue: { list } },
      ],
    });
    const fixture = TestBed.createComponent(Home);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const win: ResultRow = { mode: 'map', puzzle_date: '2026-12-25', guesses: 4, solved: true };

  it('shows a guest all four modes without asking the database', async () => {
    const list = vi.fn(async () => []);
    const { fixture, el } = setup(list, null);
    await fixture.whenStable();
    expect(el.querySelectorAll('.mode-cards > li')).toHaveLength(4);
    expect(el.textContent).toContain('Not played yet');
    expect(list).not.toHaveBeenCalled();
  });

  it("says it is checking until today's results are in", async () => {
    let finish!: (rows: ResultRow[]) => void;
    const { fixture, el } = setup(() => new Promise((resolve) => (finish = resolve)));
    fixture.detectChanges();
    await vi.waitFor(() => expect(finish).toBeDefined());
    expect(el.textContent).toContain('Checking…');
    expect(el.textContent).not.toContain('Not played yet');
    finish([win]);
    await fixture.whenStable();
    expect(el.textContent).toContain('Solved in 4 guesses');
    expect(el.textContent).not.toContain('Checking…');
  });

  it('saves wins left on this device before it reads the results', async () => {
    const calls: string[] = [];
    const sync = vi.fn(async (id: string) => void calls.push(`sync ${id}`));
    TestBed.configureTestingModule({
      providers: [{ provide: DailySyncService, useValue: { sync } }],
    });
    const { fixture, el } = setup(async () => {
      calls.push('list');
      return [win];
    });
    await fixture.whenStable();
    expect(calls).toEqual(['sync u1', 'list']);
    expect(el.textContent).toContain('Solved in 4 guesses');
  });

  it('shows an error with a retry when the results cannot be loaded', async () => {
    const list = vi.fn(async () => [win]).mockRejectedValueOnce(new Error('offline'));
    const { fixture, el } = setup(list);
    await fixture.whenStable();
    const alert = el.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("Couldn't load your streak or today's results");
    alert!.querySelector('button')!.click();
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(el.textContent).toContain('Solved in 4 guesses');
  });
});
