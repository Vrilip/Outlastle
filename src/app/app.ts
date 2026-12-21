import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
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
  protected readonly logoutError = signal<string | null>(null);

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
