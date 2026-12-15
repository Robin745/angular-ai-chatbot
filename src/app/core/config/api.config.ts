import { InjectionToken } from '@angular/core';

export const DEFAULT_API_BASE_URL = 'https://mock-api-production-3d66e068.up.railway.app';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => DEFAULT_API_BASE_URL,
});

export function isPublicEndpoint(url: string): boolean {
  return url.includes('/api/public/') || url.includes('/api/auth/login');
}
