import { Component, inject, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  minLength,
  pattern,
  required,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormField, FormRoot, RouterLink],
  template: `
    <h1>Register</h1>
    @if (confirmEmailSent()) {
      <p role="status">
        Account created. Check your inbox for the confirmation link, then
        <a routerLink="/login">log in</a>.
      </p>
    } @else {
      <form [formRoot]="registerForm" class="auth-form">
        <div class="field">
          <label for="register-username">Username</label>
          <input
            id="register-username"
            type="text"
            autocomplete="username"
            aria-describedby="register-username-hint"
            [formField]="registerForm.username"
            [attr.aria-invalid]="hasError(registerForm.username)"
          />
          <p id="register-username-hint" class="field-hint">
            @if (hasError(registerForm.username)) {
              <span class="field-error">{{ registerForm.username().errors()[0].message }}</span>
            } @else {
              3–20 letters, numbers or underscores. Other players see this name.
            }
          </p>
        </div>

        <div class="field">
          <label for="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autocomplete="email"
            [formField]="registerForm.email"
            [attr.aria-invalid]="hasError(registerForm.email)"
            [attr.aria-describedby]="hasError(registerForm.email) ? 'register-email-error' : null"
          />
          @if (hasError(registerForm.email)) {
            <p id="register-email-error" class="field-error">
              {{ registerForm.email().errors()[0].message }}
            </p>
          }
        </div>

        <div class="field">
          <label for="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            autocomplete="new-password"
            aria-describedby="register-password-hint"
            [formField]="registerForm.password"
            [attr.aria-invalid]="hasError(registerForm.password)"
          />
          <p id="register-password-hint" class="field-hint">
            @if (hasError(registerForm.password)) {
              <span class="field-error">{{ registerForm.password().errors()[0].message }}</span>
            } @else {
              At least 8 characters.
            }
          </p>
        </div>

        <div class="field">
          <label for="register-confirm-password">Confirm password</label>
          <input
            id="register-confirm-password"
            type="password"
            autocomplete="new-password"
            [formField]="registerForm.confirmPassword"
            [attr.aria-invalid]="hasError(registerForm.confirmPassword)"
            [attr.aria-describedby]="
              hasError(registerForm.confirmPassword) ? 'register-confirm-password-error' : null
            "
          />
          @if (hasError(registerForm.confirmPassword)) {
            <p id="register-confirm-password-error" class="field-error">
              {{ registerForm.confirmPassword().errors()[0].message }}
            </p>
          }
        </div>

        @if (serverError()) {
          <p class="form-error" role="alert">{{ serverError() }}</p>
        }

        <button type="submit" [disabled]="registerForm().submitting()">
          {{ registerForm().submitting() ? 'Creating account…' : 'Create account' }}
        </button>
      </form>
      <p>Already have an account? <a routerLink="/login">Log in</a></p>
    }
  `,
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly serverError = signal<string | null>(null);
  /** True when Supabase wants the email confirmed before the first login. */
  protected readonly confirmEmailSent = signal(false);
  private readonly model = signal({ username: '', email: '', password: '', confirmPassword: '' });

  protected readonly registerForm = form(
    this.model,
    (f) => {
      required(f.username, { message: 'Choose a username.' });
      // Same rule as the check constraint on profiles.username in schema.sql.
      pattern(f.username, /^[A-Za-z0-9_]{3,20}$/, {
        message: 'Use 3–20 letters, numbers or underscores.',
      });
      required(f.email, { message: 'Enter your email.' });
      email(f.email, { message: 'Enter a valid email address.' });
      required(f.password, { message: 'Choose a password.' });
      minLength(f.password, 8, { message: 'Use at least 8 characters.' });
      required(f.confirmPassword, { message: 'Type your password again.' });
      // Must match exactly, character for character. The account isn't created until it does.
      validate(f.confirmPassword, ({ value, valueOf }) =>
        value() === '' || value() === valueOf(f.password)
          ? null
          : { kind: 'passwordMismatch', message: 'The passwords don’t match.' },
      );
    },
    {
      submission: {
        action: async (f) => {
          this.serverError.set(null);
          const { username, email, password } = f().value();
          try {
            const { needsConfirmation } = await this.auth.signUp(email, password, username);
            if (needsConfirmation) this.confirmEmailSent.set(true);
            else await this.router.navigateByUrl('/');
          } catch (e) {
            this.serverError.set(
              e instanceof Error ? e.message : 'Could not create the account. Try again.',
            );
          }
          return undefined;
        },
      },
    },
  );

  protected hasError(field: typeof this.registerForm.email): boolean {
    return field().touched() && field().invalid();
  }
}
