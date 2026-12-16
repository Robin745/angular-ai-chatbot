import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { filter, map, Observable, Subscription } from 'rxjs';
import { AuthStore } from '@core/auth/auth.store';
import { ApiEndpoint } from '@core/config/endpoints';
import { HttpService } from '@core/http/http.service';
import { SseHttpError, SseRawEvent } from '@core/http/sse-client.service';
import {
  ChatMessage,
  ChatRequest,
  ChatResponse,
  ChatStreamEvent,
  isChatMessage,
  StreamDonePayload,
  StreamTokenPayload,
} from '@core/models/api.models';
import { StorageService } from '@core/storage/storage.service';
import { extractErrorMessage } from '@core/utils/error.util';

const CHAT_CACHE_PREFIX = 'aria_chat_history_';

type ReplyTarget =
  | { readonly mode: 'new'; readonly userMessageId: string }
  | { readonly mode: 'retry-cut'; readonly botMessageId: string; readonly previousContent: string };

@Injectable()
export class ChatStore {
  private readonly http = inject(HttpService);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);
  private readonly destroyRef = inject(DestroyRef);

  private historySub: Subscription | null = null;
  private replySub: Subscription | null = null;

  private readonly messagesSignal = signal<ChatMessage[]>([]);
  private readonly loadingHistorySignal = signal(true);
  private readonly historyErrorSignal = signal<string | null>(null);
  private readonly sendingSignal = signal(false);
  private readonly streamingMessageIdSignal = signal<string | null>(null);
  private readonly useStreamingSignal = signal(true);
  private readonly sendErrorSignal = signal<string | null>(null);

  readonly messages = this.messagesSignal.asReadonly();
  readonly loadingHistory = this.loadingHistorySignal.asReadonly();
  readonly historyError = this.historyErrorSignal.asReadonly();
  readonly sending = this.sendingSignal.asReadonly();
  readonly streamingMessageId = this.streamingMessageIdSignal.asReadonly();
  readonly useStreaming = this.useStreamingSignal.asReadonly();
  readonly sendError = this.sendErrorSignal.asReadonly();

  readonly showTypingIndicator = computed(() => {
    if (!this.sendingSignal() || this.streamingMessageIdSignal() !== null) {
      return false;
    }
    return !this.messagesSignal().some((m) => m.retrying);
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.historySub?.unsubscribe();
      this.replySub?.unsubscribe();
    });
  }

  init(): void {
    const cached = this.loadCachedMessages();
    if (cached.length > 0) {
      this.messagesSignal.set(cached);
      this.loadingHistorySignal.set(false);
    }
    this.loadHistory();
  }

  loadHistory(): void {
    this.historySub?.unsubscribe();
    if (this.messagesSignal().length === 0) {
      this.loadingHistorySignal.set(true);
    }
    this.historyErrorSignal.set(null);

    this.historySub = this.http.get<ChatMessage[]>(ApiEndpoint.MESSAGES).subscribe({
      next: (serverMessages) => {
        if (!this.sendingSignal()) {
          this.messagesSignal.set(serverMessages);
          this.persistMessages(serverMessages);
        }
        this.loadingHistorySignal.set(false);
      },
      error: (err: unknown) => {
        if (this.messagesSignal().length === 0) {
          this.historyErrorSignal.set(extractErrorMessage(err, 'Failed to load chat history.'));
        }
        this.loadingHistorySignal.set(false);
      },
    });
  }

  toggleStreamingMode(): void {
    if (this.sendingSignal()) {
      return;
    }
    this.useStreamingSignal.update((enabled) => !enabled);
  }

  sendMessage(rawText: string): void {
    const text = rawText.trim();
    if (!text || this.sendingSignal()) {
      return;
    }

    this.sendErrorSignal.set(null);

    const userMsg: ChatMessage = {
      id: this.createLocalId('user'),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    this.appendMessage(userMsg);
    this.dispatchReply({ mode: 'new', userMessageId: userMsg.id }, text);
  }

  retryMessage(messageId: string): void {
    if (this.sendingSignal()) {
      return;
    }
    const target = this.messagesSignal().find((m) => m.id === messageId);
    if (!target) {
      return;
    }

    if (target.role === 'bot' && target.status === 'cut') {
      const prompt = target.promptText ?? this.findPrecedingUserPrompt(target.id);
      if (!prompt) {
        return;
      }

      const previousContent = target.content;
      this.sendErrorSignal.set(null);
      this.updateMessage(target.id, (msg) => ({
        id: msg.id,
        role: 'bot',
        content: '',
        timestamp: new Date().toISOString(),
        promptText: prompt,
        retrying: true,
      }));
      this.dispatchReply({ mode: 'retry-cut', botMessageId: target.id, previousContent }, prompt);
      return;
    }

    this.sendErrorSignal.set(null);
    this.updateMessage(messageId, (msg) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      timestamp: new Date().toISOString(),
    }));
    this.dispatchReply({ mode: 'new', userMessageId: messageId }, target.content);
  }

  private dispatchReply(target: ReplyTarget, prompt: string): void {
    this.replySub?.unsubscribe();
    this.sendingSignal.set(true);
    this.streamingMessageIdSignal.set(null);

    if (this.useStreamingSignal()) {
      this.runStreamReply(target, prompt);
    } else {
      this.runStandardReply(target, prompt);
    }
  }

  private runStandardReply(target: ReplyTarget, prompt: string): void {
    this.replySub = this.http
      .post<ChatResponse, ChatRequest>(ApiEndpoint.CHAT, { message: prompt })
      .subscribe({
        next: (response) => {
          if (target.mode === 'retry-cut') {
            this.updateMessage(target.botMessageId, (msg) => ({
              id: msg.id,
              role: 'bot',
              content: response.reply,
              timestamp: new Date().toISOString(),
            }));
            this.persistMessages(this.messagesSignal());
          } else {
            this.appendMessage({
              id: this.createLocalId('bot'),
              role: 'bot',
              content: response.reply,
              timestamp: new Date().toISOString(),
            });
          }
          this.sendingSignal.set(false);
        },
        error: (err: unknown) => {
          this.handleReplyError(target, null, prompt, err);
        },
      });
  }

  private runStreamReply(target: ReplyTarget, prompt: string): void {
    let activeBotId: string | null = target.mode === 'retry-cut' ? target.botMessageId : null;
    let receivedToken = false;

    this.replySub = this.streamChatEvents(prompt).subscribe({
      next: (event) => {
        if (event.type === 'token') {
          if (!activeBotId) {
            activeBotId = this.createLocalId('bot-stream');
            this.appendMessage({
              id: activeBotId,
              role: 'bot',
              content: event.token,
              timestamp: new Date().toISOString(),
              promptText: prompt,
            });
          } else {
            this.updateMessage(activeBotId, (msg) => ({
              ...msg,
              content: msg.content + event.token,
              retrying: false,
            }));
          }

          if (!receivedToken) {
            receivedToken = true;
            this.streamingMessageIdSignal.set(activeBotId);
          }
        } else if (event.type === 'done' && activeBotId) {
          this.updateMessage(activeBotId, (msg) => ({
            id: event.id,
            role: 'bot',
            content: msg.content,
            timestamp: msg.timestamp,
          }));
          this.persistMessages(this.messagesSignal());
        }
      },
      error: (err: unknown) => {
        this.streamingMessageIdSignal.set(null);
        this.handleReplyError(target, activeBotId, prompt, err);
      },
      complete: () => {
        this.streamingMessageIdSignal.set(null);
        if (!receivedToken) {
          this.handleReplyError(target, activeBotId, prompt, new Error('The connection dropped.'));
          return;
        }
        this.persistMessages(this.messagesSignal());
        this.sendingSignal.set(false);
      },
    });
  }

  private handleReplyError(
    target: ReplyTarget,
    activeBotId: string | null,
    prompt: string,
    err: unknown,
  ): void {
    this.sendingSignal.set(false);

    if (err instanceof SseHttpError && err.status === 401) {
      this.authStore.handleSessionExpired(this.router.url);
      return;
    }

    if (activeBotId || target.mode === 'retry-cut') {
      const botId = activeBotId ?? (target.mode === 'retry-cut' ? target.botMessageId : '');
      const fallbackContent = target.mode === 'retry-cut' ? target.previousContent : '';
      const reason = extractErrorMessage(err, 'The reply was cut off.');
      this.sendErrorSignal.set(reason);
      this.updateMessage(botId, (msg) => ({
        ...msg,
        content: msg.content || fallbackContent,
        status: 'cut',
        promptText: prompt,
        retrying: false,
      }));
      return;
    }

    const reason = extractErrorMessage(err, 'The connection dropped.');
    this.sendErrorSignal.set(reason);
    this.updateMessage(target.userMessageId, (msg) => ({
      ...msg,
      status: 'failed',
      errorReason: reason,
    }));
  }

  private updateMessage(id: string, updater: (msg: ChatMessage) => ChatMessage): void {
    this.messagesSignal.update((list) => list.map((msg) => (msg.id === id ? updater(msg) : msg)));
  }

  private appendMessage(message: ChatMessage): void {
    this.messagesSignal.update((list) => {
      const next = [...list, message];
      this.persistMessages(next);
      return next;
    });
  }

  private findPrecedingUserPrompt(botMessageId: string): string | null {
    const list = this.messagesSignal();
    const index = list.findIndex((m) => m.id === botMessageId);
    for (let i = index - 1; i >= 0; i--) {
      if (list[i].role === 'user') {
        return list[i].content;
      }
    }
    return null;
  }

  private getCacheKey(): string | null {
    const username = this.authStore.username();
    return username ? `${CHAT_CACHE_PREFIX}${username}` : null;
  }

  private loadCachedMessages(): ChatMessage[] {
    const key = this.getCacheKey();
    if (!key) {
      return [];
    }
    const cached = this.storage.getJson<ChatMessage[]>(
      key,
      (value): value is ChatMessage[] =>
        Array.isArray(value) && value.every((item) => isChatMessage(item)),
    );
    return cached ? cached.filter((m) => !m.status) : [];
  }

  private persistMessages(messages: ChatMessage[]): void {
    const key = this.getCacheKey();
    if (key) {
      this.storage.setJson(
        key,
        messages.filter((m) => !m.status && !m.retrying),
      );
    }
  }

  private streamChatEvents(message: string): Observable<ChatStreamEvent> {
    const token = this.authStore.getToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
    return this.http.postStream<ChatRequest>(ApiEndpoint.CHAT_STREAM, { message }, headers).pipe(
      map((raw) => this.parseChatStreamEvent(raw)),
      filter((event): event is ChatStreamEvent => event !== null),
    );
  }

  private parseChatStreamEvent(raw: SseRawEvent): ChatStreamEvent | null {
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

  private createLocalId(prefix: string): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
