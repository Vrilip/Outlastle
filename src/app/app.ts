import { Component, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { DailySyncService } from './data/daily-sync.service';
import { StatusBar } from './shared/status-bar/status-bar';
import { UserSearch } from './shared/user-search/user-search';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, StatusBar, UserSearch],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly dailySync = inject(DailySyncService);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  protected readonly logoutError = signal<string | null>(null);

  constructor() {
    // Whatever page a player logs in from, save the wins they made as a guest.
    effect(() => {
      const userId = this.auth.user()?.id;
      // If it fails, the home and stats pages try again.
      if (userId) this.dailySync.sync(userId).catch(() => undefined);
    });
  }

  /** With <base href="/">, "#main" means the home page's #main, so the link would leave the page. */
  protected skipToMain(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  protected async logOut(): Promise<void> {
    this.logoutError.set(null);
    try {
      await this.auth.signOut();
      await this.router.navigateByUrl('/');
    } catch {
      this.logoutError.set('Could not log out. Check your connection and try again.');
    }
  }
}
