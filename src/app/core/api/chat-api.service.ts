import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { filter, map, Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { SseClient, SseRawEvent } from '../http/sse-client.service';
import {
  ChatMessage,
  ChatRequest,
  ChatResponse,
  ChatStreamEvent,
  StreamDonePayload,
  StreamTokenPayload,
} from '../models/api.models';

@Injectable({
  providedIn: 'root',
})
export class ChatApiService {
  private readonly http = inject(HttpClient);
  private readonly sseClient = inject(SseClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getMessages(): Observable<ChatMessage[]> {
    return this.http.get<ChatMessage[]>(`${this.baseUrl}/api/messages`);
  }

  sendMessage(message: string): Observable<ChatResponse> {
    const body: ChatRequest = { message };
    return this.http.post<ChatResponse>(`${this.baseUrl}/api/chat`, body);
  }

  streamMessage(message: string): Observable<ChatStreamEvent> {
    const body: ChatRequest = { message };
    return this.sseClient.postStream(`${this.baseUrl}/api/chat/stream`, body).pipe(
      map((raw) => this.toChatStreamEvent(raw)),
      filter((event): event is ChatStreamEvent => event !== null)
    );
  }

  private toChatStreamEvent(raw: SseRawEvent): ChatStreamEvent | null {
    try {
      const parsed: unknown = JSON.parse(raw.data);
      if (raw.event === 'token' && this.isTokenPayload(parsed)) {
        return { type: 'token', token: parsed.token };
      }
      if (raw.event === 'done' && this.isDonePayload(parsed)) {
        return { type: 'done', id: parsed.id };
      }
    } catch {
      // Ignore malformed SSE JSON frames
    }
    return null;
  }

  private isTokenPayload(value: unknown): value is StreamTokenPayload {
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as Record<string, unknown>)['token'] === 'string'
    );
  }

  private isDonePayload(value: unknown): value is StreamDonePayload {
    return (
      typeof value === 'object' &&
      value !== null &&
      typeof (value as Record<string, unknown>)['id'] === 'string'
    );
  }
}
