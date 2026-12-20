import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GameItem } from '../../game/attribute-types';
import { GuessInput } from './guess-input';

@Component({
  imports: [GuessInput],
  template: `<app-guess-input
    label="Guess"
    [options]="options()"
    (picked)="picked.push($event)"
  />`,
})
class Host {
  readonly options = signal<GameItem[]>([
    { id: 'a', name: 'Leland Coyle' },
    { id: 'b', name: 'Mother Gooseberry' },
    { id: 'c', name: 'Franco Barbi' },
  ]);
  readonly picked: GameItem[] = [];
}

describe('GuessInput', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const key = async (k: string) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: k }));
      await fixture.whenStable();
    };
    return { fixture, input, type, key };
  }

  it('suggests matching names and opens the list', async () => {
    const { fixture, input, type } = await setup();
    await type('coy');
    const options = fixture.nativeElement.querySelectorAll('[role="option"]');
    expect([...options].map((o) => (o as HTMLElement).textContent?.trim())).toEqual([
      'Leland Coyle',
    ]);
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('picks the highlighted suggestion with the keyboard', async () => {
    const { fixture, input, type, key } = await setup();
    await type('r'); // Mother Gooseberry, Franco Barbi
    await key('ArrowDown');
    await key('Enter');
    expect(fixture.componentInstance.picked.map((p) => p.id)).toEqual(['c']);
    expect(input.value).toBe('');
  });

  it('closes with Escape', async () => {
    const { input, type, key } = await setup();
    await type('co');
    await key('Escape');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });
});
