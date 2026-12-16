import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, map, Observable } from 'rxjs';
import { AuthStore } from '@core/auth/auth.store';
import { ApiEndpoint } from '@core/config/endpoints';
import { HttpService } from '@core/http/http.service';
import { SseClient, SseRawEvent } from '@core/http/sse-client.service';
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

@Injectable()
export class ChatStore {
  private readonly http = inject(HttpService);
  private readonly sseClient = inject(SseClient);
  private readonly authStore = inject(AuthStore);
  private readonly storage = inject(StorageService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly messagesSignal = signal<ChatMessage[]>([]);
  private readonly loadingHistorySignal = signal(true);
  private readonly historyErrorSignal = signal<string | null>(null);
  private readonly sendingSignal = signal(false);
  private readonly streamingMessageIdSignal = signal<string | null>(null);
  private readonly useStreamingSignal = signal(true);
  private readonly sendErrorSignal = signal<string | null>(null);
  private readonly failedMessageIdSignal = signal<string | null>(null);

  readonly messages = this.messagesSignal.asReadonly();
  readonly loadingHistory = this.loadingHistorySignal.asReadonly();
  readonly historyError = this.historyErrorSignal.asReadonly();
  readonly sending = this.sendingSignal.asReadonly();
  readonly streamingMessageId = this.streamingMessageIdSignal.asReadonly();
  readonly useStreaming = this.useStreamingSignal.asReadonly();
  readonly sendError = this.sendErrorSignal.asReadonly();

  readonly failedMessage = computed(() => {
    const failedId = this.failedMessageIdSignal();
    if (!failedId) {
      return null;
    }
    return this.messagesSignal().find((m) => m.id === failedId)?.content ?? null;
  });

  readonly showTypingIndicator = computed(() => {
    if (!this.sendingSignal() || this.streamingMessageIdSignal() !== null) {
      return false;
    }
    // Hide the standalone typing bubble when an existing bot bubble is showing inline retrying dots
    return !this.messagesSignal().some((m) => m.retrying);
  });

  init(): void {
    const cached = this.loadCachedMessages();
    if (cached.length > 0) {
      this.messagesSignal.set(cached);
      this.loadingHistorySignal.set(false);
    }
    this.loadHistory();
  }

  loadHistory(): void {
    if (this.messagesSignal().length === 0) {
      this.loadingHistorySignal.set(true);
    }
    this.historyErrorSignal.set(null);

    this.http
      .get<ChatMessage[]>(ApiEndpoint.MESSAGES)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (serverMessages) => {
          this.messagesSignal.set(serverMessages);
          this.persistMessages(serverMessages);
          this.loadingHistorySignal.set(false);
        },
        error: (err: unknown) => {
          this.historyErrorSignal.set(extractErrorMessage(err, 'Failed to load chat history.'));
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
    this.failedMessageIdSignal.set(null);

    const userMsg: ChatMessage = {
      id: this.createLocalId('user'),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    this.appendMessage(userMsg);
    this.dispatch(userMsg.id, text);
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
      this.retryCutReply(target);
      return;
    }

    this.sendErrorSignal.set(null);
    this.failedMessageIdSignal.set(null);

    this.messagesSignal.update((list) =>
      list.map((msg) =>
        msg.id === messageId
          ? { id: msg.id, role: msg.role, content: msg.content, timestamp: new Date().toISOString() }
          : msg
      )
    );

    this.dispatch(messageId, target.content);
  }

  retryFailedMessage(): void {
    const failedId = this.failedMessageIdSignal();
    if (failedId) {
      this.retryMessage(failedId);
    }
  }

  private retryCutReply(botMsg: ChatMessage): void {
    const prompt = botMsg.promptText ?? this.findPrecedingUserPrompt(botMsg.id);
    if (!prompt) {
      return;
    }

    this.sendErrorSignal.set(null);
    this.sendingSignal.set(true);
    this.streamingMessageIdSignal.set(null);

    // Clear cut status and show inline "Aria is answering" inside the same bubble
    this.messagesSignal.update((list) =>
      list.map((msg) =>
        msg.id === botMsg.id
          ? {
              id: msg.id,
              role: 'bot',
              content: '',
              timestamp: new Date().toISOString(),
              promptText: prompt,
              retrying: true,
            }
          : msg
      )
    );

    if (this.useStreamingSignal()) {
      this.streamIntoExistingBubble(botMsg.id, prompt);
    } else {
      this.http
        .post<ChatResponse, ChatRequest>(ApiEndpoint.CHAT, { message: prompt })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (response) => {
            this.messagesSignal.update((list) => {
              const updated = list.map((msg) =>
                msg.id === botMsg.id
                  ? {
                      id: msg.id,
                      role: 'bot' as const,
                      content: response.reply,
                      timestamp: new Date().toISOString(),
                    }
                  : msg
              );
              this.persistMessages(updated);
              return updated;
            });
            this.sendingSignal.set(false);
          },
          error: (err: unknown) => {
            this.markReplyCut(botMsg.id, prompt, extractErrorMessage(err, 'The reply was cut off.'));
          },
        });
    }
  }

  private dispatch(userMessageId: string, text: string): void {
    this.sendingSignal.set(true);
    this.streamingMessageIdSignal.set(null);

    if (this.useStreamingSignal()) {
      this.sendWithStream(userMessageId, text);
    } else {
      this.sendStandard(userMessageId, text);
    }
  }

  private sendStandard(userMessageId: string, text: string): void {
    this.http
      .post<ChatResponse, ChatRequest>(ApiEndpoint.CHAT, { message: text })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.appendMessage({
            id: this.createLocalId('bot'),
            role: 'bot',
            content: response.reply,
            timestamp: new Date().toISOString(),
          });
          this.sendingSignal.set(false);
        },
        error: (err: unknown) => {
          this.markMessageFailed(
            userMessageId,
            extractErrorMessage(err, 'The connection dropped.')
          );
        },
      });
  }

  private sendWithStream(userMessageId: string, text: string): void {
    let activeBotId: string | null = null;

    this.streamChatEvents(text)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (event) => {
          if (event.type === 'token') {
            if (!activeBotId) {
              activeBotId = this.createLocalId('bot-stream');
              this.streamingMessageIdSignal.set(activeBotId);
              this.appendMessage({
                id: activeBotId,
                role: 'bot',
                content: event.token,
                timestamp: new Date().toISOString(),
                promptText: text,
              });
            } else {
              const targetId = activeBotId;
              this.messagesSignal.update((list) =>
                list.map((msg) =>
                  msg.id === targetId ? { ...msg, content: msg.content + event.token } : msg
                )
              );
            }
          } else if (event.type === 'done' && activeBotId) {
            const targetId = activeBotId;
            this.messagesSignal.update((list) => {
              const updated = list.map((msg) =>
                msg.id === targetId
                  ? { id: event.id, role: 'bot' as const, content: msg.content, timestamp: msg.timestamp }
                  : msg
              );
              this.persistMessages(updated);
              return updated;
            });
          }
        },
        error: (err: unknown) => {
          this.streamingMessageIdSignal.set(null);
          if (activeBotId) {
            // Keep partial text and mark it as cut off so user can retry in the same bubble
            this.markReplyCut(
              activeBotId,
              text,
              extractErrorMessage(err, 'The reply was cut off.')
            );
          } else {
            this.markMessageFailed(
              userMessageId,
              extractErrorMessage(err, 'The connection dropped.')
            );
          }
        },
        complete: () => {
          this.persistMessages(this.messagesSignal());
          this.streamingMessageIdSignal.set(null);
          this.sendingSignal.set(false);
        },
      });
  }

  private streamIntoExistingBubble(botMessageId: string, prompt: string): void {
    let receivedAnyToken = false;

    this.streamChatEvents(prompt)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (event) => {
          if (event.type === 'token') {
            if (!receivedAnyToken) {
              receivedAnyToken = true;
              this.streamingMessageIdSignal.set(botMessageId);
            }
            this.messagesSignal.update((list) =>
              list.map((msg) =>
                msg.id === botMessageId
                  ? { ...msg, content: msg.content + event.token, retrying: false }
                  : msg
              )
            );
          } else if (event.type === 'done') {
            this.messagesSignal.update((list) => {
              const updated = list.map((msg) =>
                msg.id === botMessageId
                  ? { id: event.id, role: 'bot' as const, content: msg.content, timestamp: msg.timestamp }
                  : msg
              );
              this.persistMessages(updated);
              return updated;
            });
          }
        },
        error: (err: unknown) => {
          this.streamingMessageIdSignal.set(null);
          this.markReplyCut(
            botMessageId,
            prompt,
            extractErrorMessage(err, 'The reply was cut off.')
          );
        },
        complete: () => {
          this.persistMessages(this.messagesSignal());
          this.streamingMessageIdSignal.set(null);
          this.sendingSignal.set(false);
        },
      });
  }

  private markMessageFailed(userMessageId: string, reason: string): void {
    this.sendingSignal.set(false);
    this.failedMessageIdSignal.set(userMessageId);
    this.sendErrorSignal.set(reason);
    this.messagesSignal.update((list) =>
      list.map((msg) =>
        msg.id === userMessageId
          ? { ...msg, status: 'failed' as const, errorReason: reason }
          : msg
      )
    );
  }

  private markReplyCut(botMessageId: string, prompt: string, reason: string): void {
    this.sendingSignal.set(false);
    this.sendErrorSignal.set(reason);
    this.messagesSignal.update((list) =>
      list.map((msg) =>
        msg.id === botMessageId
          ? { ...msg, status: 'cut' as const, promptText: prompt, retrying: false }
          : msg
      )
    );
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

  private appendMessage(message: ChatMessage): void {
    this.messagesSignal.update((list) => {
      const next = [...list, message];
      this.persistMessages(next);
      return next;
    });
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
        Array.isArray(value) && value.every((item) => isChatMessage(item))
    );
    return cached ? cached.filter((m) => !m.status) : [];
  }

  private persistMessages(messages: ChatMessage[]): void {
    const key = this.getCacheKey();
    if (key) {
      this.storage.setJson(
        key,
        messages.filter((m) => !m.status && !m.retrying)
      );
    }
  }

  private streamChatEvents(message: string): Observable<ChatStreamEvent> {
    const streamUrl = this.http.buildUrl(ApiEndpoint.CHAT_STREAM);
    return this.sseClient.postStream<ChatRequest>(streamUrl, { message }).pipe(
      map((raw) => this.parseChatStreamEvent(raw)),
      filter((event): event is ChatStreamEvent => event !== null)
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
