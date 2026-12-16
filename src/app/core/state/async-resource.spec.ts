import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { AUTH_TOKEN_KEY, AUTH_USERNAME_KEY, AuthStore, sanitizeReturnUrl } from '@core/auth/auth.store';
import { createAsyncResource } from './async-resource';

describe('createAsyncResource & AuthStore continuity', () => {
  beforeEach(() => {
    window.localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()],
    });
  });

  it('cancels the previous in-flight request when load() is triggered again', () => {
    const first$ = new Subject<string>();
    const second$ = new Subject<string>();
    let current$ = first$;

    const resource = TestBed.runInInjectionContext(() =>
      createAsyncResource(() => current$, 'Fallback error')
    );

    resource.load();
    expect(first$.observed).toBe(true);

    current$ = second$;
    resource.load();
    expect(first$.observed).toBe(false);
    expect(second$.observed).toBe(true);

    first$.next('stale');
    second$.next('fresh');
    expect(resource.data()).toBe('fresh');
    expect(resource.loading()).toBe(false);
  });

  it('preserves lastUsername on session expiry and rejects unsafe returnUrls', () => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'expired-token');
    window.localStorage.setItem(AUTH_USERNAME_KEY, 'candidate-moshiur');

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const authStore = TestBed.inject(AuthStore);

    authStore.handleSessionExpired('//evil.example.com');

    expect(authStore.isAuthenticated()).toBe(false);
    expect(authStore.username()).toBeNull();
    expect(authStore.lastUsername()).toBe('candidate-moshiur');
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], { queryParams: { reason: 'expired' } });

    expect(sanitizeReturnUrl('/chat')).toBe('/chat');
    expect(sanitizeReturnUrl('//evil.com')).toBe('/dashboard');
    expect(sanitizeReturnUrl('https://evil.com')).toBe('/dashboard');
    expect(sanitizeReturnUrl('/login')).toBe('/dashboard');
  });
});
