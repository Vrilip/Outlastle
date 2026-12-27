import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService, Profile } from '../../core/auth.service';
import { FriendsService } from '../../data/friends.service';
import { UserSearch } from './user-search';

const friend = { id: 'f1', username: 'friend_one' } as Profile;

describe('UserSearch', () => {
  async function setup() {
    const changes = signal(0);
    const saved = [friend];
    const friends = {
      changes,
      search: vi.fn(async () => [
        { id: 'f1', username: 'friend_one' },
        { id: 's2', username: 'stranger' },
      ]),
      list: vi.fn(async () => [...saved]),
      add: vi.fn(async (_userId: string, id: string) => {
        saved.push({ id, username: 'stranger' } as Profile);
        changes.update((v) => v + 1);
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: signal({ id: 'me' }) } },
        { provide: FriendsService, useValue: friends },
      ],
    });
    const fixture = TestBed.createComponent(UserSearch);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const type = async (text: string) => {
      const input = el.querySelector('input')!;
      input.value = text;
      input.dispatchEvent(new Event('input'));
      // Wait out the delay before searching.
      await new Promise((resolve) => setTimeout(resolve, 300));
      await fixture.whenStable();
    };
    /** What the friend's stats page does when you remove them there. */
    const removeElsewhere = async (id: string) => {
      saved.splice(
        saved.findIndex((f) => f.id === id),
        1,
      );
      changes.update((v) => v + 1);
      await fixture.whenStable();
    };
    return { el, friends, type, fixture, removeElsewhere };
  }

  it('has a labelled search box', async () => {
    const { el } = await setup();
    expect(el.querySelector('label[for="user-search-input"]')?.textContent).toContain(
      'Find players by username',
    );
  });

  it("doesn't search below 2 characters", async () => {
    const { el, friends, type } = await setup();
    await type('f');
    expect(friends.search).not.toHaveBeenCalled();
    expect(el.querySelector('.results')).toBeNull();
  });

  it('lists matches: friends link to their stats, others can be added', async () => {
    const { el, friends, type } = await setup();
    await type('fr');
    expect(friends.search).toHaveBeenCalledWith('fr');
    const items = [...el.querySelectorAll('li')];
    expect(items).toHaveLength(2);
    expect(items[0].querySelector('a')?.getAttribute('href')).toBe('/users/f1');
    expect(items[1].querySelector('button')?.getAttribute('aria-label')).toBe(
      'Add stranger as a friend',
    );
    expect(el.querySelector('[role="status"]')?.textContent).toContain('2 players found.');
  });

  it('shows an error with a retry when the search fails', async () => {
    const { el, friends, type, fixture } = await setup();
    friends.search.mockRejectedValueOnce(new Error('offline'));
    await type('fr');
    const alert = el.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain("Couldn't search");
    alert!.querySelector('button')!.click();
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(el.querySelectorAll('li')).toHaveLength(2);
  });

  it('adds a friend and swaps the button for a stats link', async () => {
    const { el, friends, type, fixture } = await setup();
    await type('st');
    el.querySelectorAll('li')[1].querySelector('button')!.click();
    await fixture.whenStable();
    expect(friends.add).toHaveBeenCalledWith('me', 's2');
    expect(el.querySelectorAll('li')[1].querySelector('a')?.getAttribute('href')).toBe('/users/s2');
    expect(el.querySelector('[role="status"]')?.textContent).toContain(
      'stranger added to your friends.',
    );
  });

  it('offers Add again after that friend is removed on another page', async () => {
    const { el, type, fixture, removeElsewhere } = await setup();
    await type('st');
    el.querySelectorAll('li')[1].querySelector('button')!.click();
    await fixture.whenStable();
    await removeElsewhere('s2');
    expect(el.querySelectorAll('li')[1].querySelector('button')?.textContent).toContain('Add');
  });

  it('closes the results with Escape', async () => {
    const { el, type, fixture } = await setup();
    await type('fr');
    el.querySelector('input')!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();
    expect(el.querySelector('.results')).toBeNull();
  });
});
