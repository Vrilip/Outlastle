import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TileView } from '../../game/attribute-types';
import { AttributeTile } from './attribute-tile';

@Component({
  imports: [AttributeTile],
  template: `<table>
    <tbody>
      <tr>
        <td app-attribute-tile [tile]="tile()"></td>
      </tr>
    </tbody>
  </table>`,
})
class Host {
  readonly tile = signal<TileView>({
    label: 'Cooldown',
    text: '30 s',
    verdict: { state: 'wrong', arrow: 'up' },
  });
}

describe('AttributeTile', () => {
  it('shows the value, a text label and the arrow direction in words', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const td: HTMLElement = fixture.nativeElement.querySelector('td');
    expect(td.classList).toContain('tile--wrong');
    expect(td.textContent).toContain('30 s');
    expect(td.textContent).toContain('Wrong');
    expect(td.textContent).toContain('Higher');
  });

  it('shows a partial tile as Partial, never with Higher or Lower', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.tile.set({
      label: 'Rig',
      text: 'Stun',
      verdict: { state: 'partial', arrow: 'up' },
    });
    await fixture.whenStable();
    const td: HTMLElement = fixture.nativeElement.querySelector('td');
    expect(td.classList).toContain('tile--partial');
    expect(td.textContent).toContain('Partial');
    expect(td.textContent).not.toContain('Higher');
    expect(td.textContent).not.toContain('Lower');
  });
});
