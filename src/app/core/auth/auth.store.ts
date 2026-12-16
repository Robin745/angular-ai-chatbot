import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { ApiEndpoint } from '@core/config/endpoints';
import { HttpService } from '@core/http/http.service';
import { LoginRequest, LoginResponse } from '@core/models/api.models';
import { StorageService } from '@core/storage/storage.service';

export const AUTH_TOKEN_KEY = 'aria_auth_token';
export const AUTH_USERNAME_KEY = 'aria_auth_username';

export function sanitizeReturnUrl(url: string | null | undefined, fallback = '/dashboard'): string {
  if (!url || !url.startsWith('/') || url.startsWith('//') || url === '/login') {
    return fallback;
  }
  return url;
}

@Injectable({
  providedIn: 'root',
})
export class AuthStore {
  private readonly http = inject(HttpService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  private readonly tokenSignal = signal<string | null>(this.storage.getItem(AUTH_TOKEN_KEY));
  private readonly usernameSignal = signal<string | null>(this.storage.getItem(AUTH_USERNAME_KEY));
  private readonly lastUsernameSignal = signal<string | null>(null);
  private readonly sessionNoticeSignal = signal<string | null>(null);

  readonly token = this.tokenSignal.asReadonly();
  readonly username = this.usernameSignal.asReadonly();
  readonly lastUsername = this.lastUsernameSignal.asReadonly();
  readonly sessionNotice = this.sessionNoticeSignal.asReadonly();

  readonly isAuthenticated = computed(() => {
    const current = this.tokenSignal();
    return typeof current === 'string' && current.trim().length > 0;
  });

  login(credentials: LoginRequest): Observable<LoginResponse> {
    const trimmedUsername = credentials.username.trim();
    return this.http
      .post<LoginResponse, LoginRequest>(ApiEndpoint.LOGIN, {
        username: trimmedUsername,
        password: credentials.password,
      })
      .pipe(
        tap((response) => {
          this.setSession(response.token, trimmedUsername);
          this.lastUsernameSignal.set(null);
          this.sessionNoticeSignal.set(null);
        })
      );
  }

  logout(): void {
    this.clearSession();
    this.lastUsernameSignal.set(null);
    this.sessionNoticeSignal.set(null);
    void this.router.navigate(['/']);
  }

  handleSessionExpired(returnUrl?: string): void {
    const currentUsername = this.usernameSignal();
    this.clearSession();
    this.lastUsernameSignal.set(currentUsername);
    this.sessionNoticeSignal.set('Enter your password to pick up where you left off.');

    const queryParams: Record<string, string> = { reason: 'expired' };
    const safeReturn = sanitizeReturnUrl(returnUrl, '');
    if (safeReturn) {
      queryParams['returnUrl'] = safeReturn;
    }

    void this.router.navigate(['/login'], { queryParams });
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  private setSession(token: string, username: string): void {
    this.tokenSignal.set(token);
    this.usernameSignal.set(username);
    this.storage.setItem(AUTH_TOKEN_KEY, token);
    this.storage.setItem(AUTH_USERNAME_KEY, username);
  }

  private clearSession(): void {
    this.tokenSignal.set(null);
    this.usernameSignal.set(null);
    this.storage.removeItem(AUTH_TOKEN_KEY);
    this.storage.removeItem(AUTH_USERNAME_KEY);
  }
}
