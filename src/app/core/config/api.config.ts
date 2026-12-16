import { InjectionToken } from '@angular/core';
import { environment } from '@env/environment';
import { ApiEndpoint } from './endpoints';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl,
});

export function isPublicEndpoint(url: string): boolean {
  return url.includes('/api/public/') || url.includes(ApiEndpoint.LOGIN);
}
