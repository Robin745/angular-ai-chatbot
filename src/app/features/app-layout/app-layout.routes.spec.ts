import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { routes } from '../../app.routes';
import { ChatApiService } from '../../core/api/chat-api.service';
import { DashboardApiService } from '../../core/api/dashboard-api.service';
import { HomeApiService } from '../../core/api/home-api.service';
import { AUTH_TOKEN_KEY, AUTH_USERNAME_KEY } from '../../core/auth/auth.store';

describe('AppLayout parent routing', () => {
  let dashboardApiMock: { getDashboard: ReturnType<typeof vi.fn> };
  let chatApiMock: {
    getMessages: ReturnType<typeof vi.fn>;
    sendMessage: ReturnType<typeof vi.fn>;
    streamMessage: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    window.localStorage.clear();
    dashboardApiMock = {
      getDashboard: vi.fn().mockReturnValue(
        of({
          user: {
            username: 'candidate-test',
            displayName: 'Test User',
            email: 'test@example.com',
            role: 'Member',
          },
          stats: [{ label: 'Messages sent', value: 1 }],
          recentActivity: [],
        })
      ),
    };
    chatApiMock = {
      getMessages: vi.fn().mockReturnValue(of([])),
      sendMessage: vi.fn(),
      streamMessage: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        { provide: DashboardApiService, useValue: dashboardApiMock },
        { provide: ChatApiService, useValue: chatApiMock },
        {
          provide: HomeApiService,
          useValue: {
            getPublicHome: vi.fn().mockReturnValue(
              of({
                title: 'Aria',
                tagline: 'Fast answers',
                features: [],
                stats: [],
                announcements: [],
              })
            ),
          },
        },
      ],
    });
  });

  it('keeps Dashboard mounted without re-fetching when toggling between /dashboard and /chat', async () => {
    window.localStorage.setItem(AUTH_TOKEN_KEY, 'valid-token');
    window.localStorage.setItem(AUTH_USERNAME_KEY, 'candidate-test');

    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/dashboard');
    expect(dashboardApiMock.getDashboard).toHaveBeenCalledTimes(1);

    await harness.navigateByUrl('/chat');
    expect(dashboardApiMock.getDashboard).toHaveBeenCalledTimes(1);
    expect(chatApiMock.getMessages).toHaveBeenCalledTimes(1);

    await harness.navigateByUrl('/dashboard');
    expect(dashboardApiMock.getDashboard).toHaveBeenCalledTimes(1);
  });

  it('redirects unknown paths to public home without triggering authGuard', async () => {
    const router = TestBed.inject(Router);
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/does-not-exist');
    expect(router.url).toBe('/');
  });
});
