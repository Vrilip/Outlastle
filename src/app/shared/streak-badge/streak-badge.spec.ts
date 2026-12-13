import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { StreakBadge } from './streak-badge';

@Component({
  imports: [StreakBadge],
  template: `<dl><div app-streak-badge label="Current streak" [days]="1"></div></dl>`,
})
class Host {}

describe('StreakBadge', () => {
  it('shows the label as a term and the days as its value', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('dt')?.textContent).toContain('Current streak');
    expect(el.querySelector('dd')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('1 day');
  });
});
