import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthApiService } from '../api/auth-api.service';
import { LoginRequest, LoginResponse } from '../models/api.models';
import { StorageService } from '../storage/storage.service';

export const AUTH_TOKEN_KEY = 'aria_auth_token';
export const AUTH_USERNAME_KEY = 'aria_auth_username';

@Injectable({
  providedIn: 'root',
})
export class AuthStore {
  private readonly authApi = inject(AuthApiService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);

  private readonly tokenSignal = signal<string | null>(this.storage.getItem(AUTH_TOKEN_KEY));
  private readonly usernameSignal = signal<string | null>(this.storage.getItem(AUTH_USERNAME_KEY));
  private readonly sessionNoticeSignal = signal<string | null>(null);

  readonly token = this.tokenSignal.asReadonly();
  readonly username = this.usernameSignal.asReadonly();
  readonly sessionNotice = this.sessionNoticeSignal.asReadonly();

  readonly isAuthenticated = computed(() => {
    const current = this.tokenSignal();
    return typeof current === 'string' && current.trim().length > 0;
  });

  login(credentials: LoginRequest): Observable<LoginResponse> {
    const trimmedUsername = credentials.username.trim();
    return this.authApi
      .login({ username: trimmedUsername, password: credentials.password })
      .pipe(
        tap((response) => {
          this.setSession(response.token, trimmedUsername);
          this.sessionNoticeSignal.set(null);
        })
      );
  }

  logout(): void {
    this.clearSession();
    this.sessionNoticeSignal.set(null);
    void this.router.navigate(['/login']);
  }

  handleSessionExpired(returnUrl?: string): void {
    this.clearSession();
    this.sessionNoticeSignal.set('Your session has expired. Please sign in again to continue.');

    const queryParams: Record<string, string> = { reason: 'expired' };
    if (returnUrl && returnUrl !== '/login' && returnUrl.startsWith('/')) {
      queryParams['returnUrl'] = returnUrl;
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
