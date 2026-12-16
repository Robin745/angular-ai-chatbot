import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api.config';
import { SseClient, SseRawEvent } from './sse-client.service';

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

@Injectable({
  providedIn: 'root',
})
export class HttpService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly sseClient = inject(SseClient);

  get<TResponse>(endpoint: string, params?: QueryParams): Observable<TResponse> {
    return this.http.get<TResponse>(this.buildUrl(endpoint), {
      params: this.buildParams(params),
    });
  }

  post<TResponse, TBody = unknown>(
    endpoint: string,
    body: TBody,
    params?: QueryParams
  ): Observable<TResponse> {
    return this.http.post<TResponse>(this.buildUrl(endpoint), body, {
      params: this.buildParams(params),
    });
  }

  put<TResponse, TBody = unknown>(
    endpoint: string,
    body: TBody,
    params?: QueryParams
  ): Observable<TResponse> {
    return this.http.put<TResponse>(this.buildUrl(endpoint), body, {
      params: this.buildParams(params),
    });
  }

  patch<TResponse, TBody = unknown>(
    endpoint: string,
    body: TBody,
    params?: QueryParams
  ): Observable<TResponse> {
    return this.http.patch<TResponse>(this.buildUrl(endpoint), body, {
      params: this.buildParams(params),
    });
  }

  delete<TResponse>(endpoint: string, params?: QueryParams): Observable<TResponse> {
    return this.http.delete<TResponse>(this.buildUrl(endpoint), {
      params: this.buildParams(params),
    });
  }

  postStream<TBody = unknown>(
    endpoint: string,
    body: TBody,
    headers?: Record<string, string>
  ): Observable<SseRawEvent> {
    return this.sseClient.postStream(this.buildUrl(endpoint), body, headers);
  }

  buildUrl(endpoint: string): string {
    const normalizedBase = this.baseUrl.replace(/\/+$/, '');
    const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    return `${normalizedBase}${normalizedEndpoint}`;
  }

  private buildParams(params?: QueryParams): HttpParams | undefined {
    if (!params) {
      return undefined;
    }

    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== null && value !== undefined) {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return httpParams;
  }
}
