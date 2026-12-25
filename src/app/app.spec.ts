import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { fakeSupabase } from '../testing/fake-supabase';
import { App } from './app';
import { SUPABASE } from './core/supabase.client';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: SUPABASE, useValue: fakeSupabase() }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the main navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('nav[aria-label="Main"]')).toBeTruthy();
  });

  it('the skip link moves focus to the content without leaving the page', async () => {
    const fixture = TestBed.createComponent(App);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    el.querySelector('.skip-link')!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('main');
  });

  it('shows Log in and Register to a guest', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const text =
      (fixture.nativeElement as HTMLElement).querySelector('.nav-account')?.textContent ?? '';
    expect(text).toContain('Log in');
    expect(text).toContain('Register');
  });
});
