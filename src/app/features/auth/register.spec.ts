import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Register } from './register';

describe('Register', () => {
  async function setup() {
    const auth = { signUp: vi.fn(async () => ({ needsConfirmation: true })) };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    const fixture = TestBed.createComponent(Register);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const fill = (id: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
    };
    const submit = async (password: string, confirm: string) => {
      fill('register-username', 'new_player');
      fill('register-email', 'player@example.com');
      fill('register-password', password);
      fill('register-confirm-password', confirm);
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    };
    return { el, auth, submit };
  }

  it("doesn't create the account when the passwords don't match", async () => {
    const { el, auth, submit } = await setup();
    await submit('password123', 'Password123');
    expect(auth.signUp).not.toHaveBeenCalled();
    const confirm = el.querySelector('#register-confirm-password')!;
    expect(confirm.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('#register-confirm-password-error')?.textContent).toContain(
      'The passwords don’t match.',
    );
  });

  it('creates the account when the passwords match exactly', async () => {
    const { auth, submit } = await setup();
    await submit('password123', 'password123');
    expect(auth.signUp).toHaveBeenCalledWith('player@example.com', 'password123', 'new_player');
  });
});
