import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AUTH_TOKEN_KEY, AUTH_USERNAME_KEY } from '@core/auth/auth.store';
import { ApiEndpoint } from '@core/config/endpoints';
import { HttpService } from '@core/http/http.service';
import { routes } from '../../app.routes';

describe('AppLayout parent routing', () => {
  let apiMock: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    postStream: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    window.localStorage.clear();
    apiMock = {
      get: vi.fn((endpoint: string) => {
        if (endpoint === ApiEndpoint.DASHBOARD) {
          return of({
            user: {
              username: 'candidate-test',
              displayName: 'Test User',
              email: 'test@example.com',
              role: 'Member',
            },
            stats: [{ label: 'Messages sent', value: 1 }],
            recentActivity: [],
          });
        }
        if (endpoint === ApiEndpoint.MESSAGES) {
          return of([]);
        }
        return of({
          title: 'Aria',
          tagline: 'Fast answers',
          features: [],
          stats: [],
          announcements: [],
        });
      }),
      post: vi.fn(),
      postStream: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        { provide: HttpService, useValue: apiMock },
      ],
    });
  });

  it('keeps Dashboard mounted without re-fetching when toggling between /dashboard and /chat', async () => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'valid-token');
    window.localStorage.setItem(AUTH_USERNAME_KEY, 'candidate-test');

    const countGets = (endpoint: string): number =>
      apiMock.get.mock.calls.filter((call) => call[0] === endpoint).length;

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/dashboard');
    expect(countGets(ApiEndpoint.DASHBOARD)).toBe(1);

    await harness.navigateByUrl('/chat');
    expect(countGets(ApiEndpoint.DASHBOARD)).toBe(1);
    expect(countGets(ApiEndpoint.MESSAGES)).toBe(1);

    await harness.navigateByUrl('/dashboard');
    expect(countGets(ApiEndpoint.DASHBOARD)).toBe(1);
  });

  it('redirects unknown paths to public home without triggering authGuard', async () => {
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/does-not-exist');
    expect(router.url).toBe('/');
  });
});
