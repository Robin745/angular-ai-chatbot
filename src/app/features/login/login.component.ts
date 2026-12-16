import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStore, sanitizeReturnUrl } from '@core/auth/auth.store';
import { extractErrorMessage } from '@core/utils/error.util';
import { ThemeToggleComponent } from '@shared/ui/theme-toggle/theme-toggle.component';
import { AriaWordmarkComponent } from '@shared/ui/wordmark/aria-wordmark.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, AriaWordmarkComponent, ThemeToggleComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnInit, AfterViewInit {
  private readonly fb = inject(FormBuilder);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private readonly usernameInput = viewChild<ElementRef<HTMLInputElement>>('usernameInput');
  private readonly passwordInput = viewChild<ElementRef<HTMLInputElement>>('passwordInput');

  protected readonly submitting = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly capsLockOn = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly expiredNotice = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  private returnUrl = '/dashboard';

  ngOnInit(): void {
    const queryParams = this.route.snapshot.queryParamMap;
    this.returnUrl = sanitizeReturnUrl(queryParams.get('returnUrl'));

    const reason = queryParams.get('reason');
    const storeNotice = this.authStore.sessionNotice();
    if (storeNotice) {
      this.expiredNotice.set(storeNotice);
    } else if (reason === 'expired') {
      this.expiredNotice.set('Enter your password to pick up where you left off.');
    }

    const lastUsername = this.authStore.lastUsername();
    if (this.expiredNotice() && lastUsername) {
      this.form.controls.username.setValue(lastUsername);
    }
  }

  ngAfterViewInit(): void {
    requestAnimationFrame(() => {
      if (this.expiredNotice() && this.form.controls.username.value.trim().length > 0) {
        this.passwordInput()?.nativeElement.focus({ preventScroll: true });
      } else {
        this.usernameInput()?.nativeElement.focus({ preventScroll: true });
      }
    });
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
    this.passwordInput()?.nativeElement.focus();
  }

  protected onPasswordKeyEvent(event: KeyboardEvent): void {
    this.capsLockOn.set(Boolean(event.getModifierState?.('CapsLock')));
  }

  protected onPasswordBlur(): void {
    this.capsLockOn.set(false);
  }

  protected fillDemoCredentials(): void {
    this.form.patchValue({
      username: 'candidate-moshiur',
      password: 'password123',
    });
    this.error.set(null);
  }

  protected isFieldInvalid(field: 'username' | 'password'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected onFieldInput(): void {
    if (this.error()) {
      this.error.set(null);
    }
  }

  protected onSubmit(): void {
    if (this.submitting()) {
      return;
    }

    this.error.set(null);

    if (this.form.invalid) {
      this.handleInvalidForm();
      return;
    }

    const { username, password } = this.form.getRawValue();
    this.login(username, password);
  }

  private handleInvalidForm(): void {
    this.form.markAllAsTouched();
    if (this.form.controls.username.invalid) {
      this.usernameInput()?.nativeElement.focus();
    } else if (this.form.controls.password.invalid) {
      this.passwordInput()?.nativeElement.focus();
    }
  }

  private login(username: string, password: string): void {
    this.submitting.set(true);

    this.authStore
      .login({ username, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.handleLoginSuccess(),
        error: (err: unknown) => this.handleLoginError(err),
      });
  }

  private handleLoginSuccess(): void {
    this.submitting.set(false);
    this.expiredNotice.set(null);
    void this.router.navigateByUrl(this.returnUrl);
  }

  private handleLoginError(err: unknown): void {
    this.submitting.set(false);
    this.error.set(extractErrorMessage(err, 'Check your username and enter your password again.'));
    this.passwordInput()?.nativeElement.focus({ preventScroll: true });
  }
}
