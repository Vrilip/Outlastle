import { TestBed } from '@angular/core/testing';
import { LoadedPool } from '../../game/modes/mode';
import { HINT_AFTER, HintBox } from './hint-box';

const pool = { hint: () => ({ label: 'Rig', text: 'Stun' }) } as unknown as LoadedPool;

describe('HintBox', () => {
  async function render(wrongGuesses: number, shown = false) {
    const fixture = TestBed.createComponent(HintBox);
    fixture.componentRef.setInput('pool', pool);
    fixture.componentRef.setInput('answerId', 'stun-t1');
    fixture.componentRef.setInput('wrongGuesses', wrongGuesses);
    fixture.componentRef.setInput('shown', shown);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('says how many wrong guesses are left', async () => {
    const { el } = await render(HINT_AFTER - 1);
    expect(el.textContent).toContain('1 more wrong guess.');
    expect(el.querySelector('button')).toBeNull();
  });

  it('opens on click, tells the board, and moves focus to the hint', async () => {
    const { fixture, el } = await render(HINT_AFTER);
    const shown = vi.fn();
    fixture.componentInstance.shown.subscribe(shown);
    el.querySelector('button')!.click();
    await fixture.whenStable();
    expect(shown).toHaveBeenCalledExactlyOnceWith(true);
    expect(el.querySelector('p')?.textContent).toContain("the answer's Rig is Stun");
    expect(document.activeElement).toBe(el.querySelector('p'));
  });

  it('does not take focus when the hint was already open', async () => {
    const { el } = await render(HINT_AFTER, true);
    expect(el.textContent).toContain('Stun');
    expect(document.activeElement).not.toBe(el.querySelector('p'));
  });
});
