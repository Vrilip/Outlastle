import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Profile } from '../../core/auth.service';
import { filterUsers, UsersService } from '../../data/users.service';
import { Admin } from './admin';

function profile(username: string, role: Profile['role'] = 'player'): Profile {
  return {
    id: `id-${username}`,
    username,
    role,
    current_streak: 2,
    longest_streak: 5,
    perfect_streak: 0,
    last_solved_date: '2020-01-01',
    last_perfect_date: null,
    created_at: '2026-12-10T12:00:00Z',
  };
}

const USERS = [profile('Alex', 'admin'), profile('alexis'), profile('Sam')];

describe('filterUsers', () => {
  it('matches part of a username, ignoring case and spaces', () => {
    expect(filterUsers(USERS, '  ALEX ').map((u) => u.username)).toEqual(['Alex', 'alexis']);
  });

  it('keeps everyone for an empty search', () => {
    expect(filterUsers(USERS, '')).toHaveLength(3);
  });
});

describe('Admin page', () => {
  async function render(users: Profile[]) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: UsersService, useValue: { list: async () => users } },
      ],
    });
    const fixture = TestBed.createComponent(Admin);
    await fixture.whenStable();
    return fixture;
  }

  it('lists every user, each linking to their page', async () => {
    const el: HTMLElement = (await render(USERS)).nativeElement;
    expect(el.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(el.querySelector('tbody a')?.getAttribute('href')).toBe('/admin/users/id-Alex');
    expect(el.textContent).toContain('3 users.');
  });

  it('filters the table as you type', async () => {
    const fixture = await render(USERS);
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type=search]');
    input.value = 'sam';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(el.textContent).toContain('Showing 1 of 3 users.');
  });

  it('says when nothing matches', async () => {
    const fixture = await render(USERS);
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type=search]');
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No users match that search.');
  });

  it('shows 0 for a streak that has lapsed', async () => {
    const el: HTMLElement = (await render(USERS)).nativeElement;
    const cells = el.querySelectorAll('tbody tr:first-child td');
    expect(cells[0].textContent).toBe('Admin');
    expect(cells[1].textContent).toBe('0');
    expect(cells[2].textContent).toBe('5');
    expect(cells[4].textContent).toBe('10.12.2026');
  });
});
