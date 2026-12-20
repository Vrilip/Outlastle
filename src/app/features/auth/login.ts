import { Component, inject, input, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormField, FormRoot, RouterLink],
  template: `
    <h1>Log in</h1>
    <form [formRoot]="loginForm" class="auth-form">
      <div class="field">
        <label for="login-email">Email</label>
        <input
          id="login-email"
          type="email"
          autocomplete="email"
          [formField]="loginForm.email"
          [attr.aria-invalid]="hasError(loginForm.email)"
          [attr.aria-describedby]="hasError(loginForm.email) ? 'login-email-error' : null"
        />
        @if (hasError(loginForm.email)) {
          <p id="login-email-error" class="field-error">
            {{ loginForm.email().errors()[0].message }}
          </p>
        }
      </div>

      <div class="field">
        <label for="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          autocomplete="current-password"
          [formField]="loginForm.password"
          [attr.aria-invalid]="hasError(loginForm.password)"
          [attr.aria-describedby]="hasError(loginForm.password) ? 'login-password-error' : null"
        />
        @if (hasError(loginForm.password)) {
          <p id="login-password-error" class="field-error">
            {{ loginForm.password().errors()[0].message }}
          </p>
        }
      </div>

      @if (serverError()) {
        <p class="form-error" role="alert">{{ serverError() }}</p>
      }

      <button type="submit" [disabled]="loginForm().submitting()">
        {{ loginForm().submitting() ? 'Logging in…' : 'Log in' }}
      </button>
    </form>
    <p>No account yet? <a routerLink="/register">Register</a></p>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Where to go after logging in, from the `?returnUrl=` query parameter set by authGuard. */
  readonly returnUrl = input<string>();

  protected readonly serverError = signal<string | null>(null);
  private readonly model = signal({ email: '', password: '' });

  protected readonly loginForm = form(
    this.model,
    (f) => {
      required(f.email, { message: 'Enter your email.' });
      email(f.email, { message: 'Enter a valid email address.' });
      required(f.password, { message: 'Enter your password.' });
    },
    {
      submission: {
        action: async (f) => {
          this.serverError.set(null);
          const { email, password } = f().value();
          try {
            await this.auth.signIn(email, password);
            await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
          } catch (e) {
            this.serverError.set(e instanceof Error ? e.message : 'Could not log in. Try again.');
          }
          return undefined;
        },
      },
    },
  );

  protected hasError(field: typeof this.loginForm.email): boolean {
    return field().touched() && field().invalid();
  }
}

/** Only follow return URLs inside this app, never `//other-site.com`. */
function safeReturnUrl(url: string | undefined): string {
  return url?.startsWith('/') && !url.startsWith('//') ? url : '/';
}
