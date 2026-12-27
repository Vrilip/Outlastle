import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { fakeSupabase } from '../testing/fake-supabase';
import { App } from './app';
import { SUPABASE } from './core/supabase.client';
import { DailySyncService } from './data/daily-sync.service';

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

  it('saves the wins on this device for whoever is logged in', async () => {
    const sync = vi.fn(async () => undefined);
    TestBed.overrideProvider(SUPABASE, { useValue: fakeSupabase({ user: { id: 'u1' } }) });
    TestBed.overrideProvider(DailySyncService, { useValue: { sync } });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await vi.waitFor(() => expect(sync).toHaveBeenCalledWith('u1'));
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
