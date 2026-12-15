import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AUTH_TOKEN_KEY } from '../auth/auth.store';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  beforeEach(() => {
    window.localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()],
    });
  });

  it('redirects unauthenticated users to /login with returnUrl', () => {
    const router = TestBed.inject(Router);
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/chat' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fchat');
  });

  it('allows authenticated users to activate protected routes', () => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'valid-token-123');

    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/dashboard' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result).toBe(true);
  });
});
