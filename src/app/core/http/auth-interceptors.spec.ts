import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { AUTH_TOKEN_KEY, AUTH_USERNAME_KEY, AuthStore } from '../auth/auth.store';
import { authErrorInterceptor } from './auth-error.interceptor';
import { authTokenInterceptor } from './auth-token.interceptor';

describe('Auth HTTP Interceptors', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;
  let authStore: AuthStore;

  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'test-jwt-token');
    window.localStorage.setItem(AUTH_USERNAME_KEY, 'candidate-test');

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authTokenInterceptor, authErrorInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    authStore = TestBed.inject(AuthStore);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('attaches Bearer token on protected endpoints', () => {
    http.get('https://example.test/api/dashboard').subscribe();

    const req = httpMock.expectOne('https://example.test/api/dashboard');
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-jwt-token');
    req.flush({});
  });

  it('omits Bearer token on public endpoints', () => {
    http.get('https://example.test/api/public/home').subscribe();

    const req = httpMock.expectOne('https://example.test/api/public/home');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('clears session and redirects to /login on 401 from protected endpoint', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.post('https://example.test/api/chat', { message: 'hello' }).subscribe({
      error: () => {
        // expected 401
      },
    });

    const req = httpMock.expectOne('https://example.test/api/chat');
    req.flush(
      {
        status: 401,
        error: 'Unauthorized',
        message: 'Token expired',
        timestamp: '2026-12-15T12:00:00Z',
      },
      { status: 401, statusText: 'Unauthorized' }
    );

    expect(authStore.isAuthenticated()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(
      ['/login'],
      expect.objectContaining({
        queryParams: expect.objectContaining({ reason: 'expired' }),
      })
    );
  });
});
