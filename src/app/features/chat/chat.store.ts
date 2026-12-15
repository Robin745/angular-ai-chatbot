import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ChatApiService } from '../../core/api/chat-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { ChatMessage, isChatMessage } from '../../core/models/api.models';
import { StorageService } from '../../core/storage/storage.service';
import { extractErrorMessage } from '../../core/utils/error.util';

const CHAT_CACHE_PREFIX = 'aria_chat_history_';

@Injectable()
export class ChatStore {
  private readonly chatApi = inject(ChatApiService);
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
  private readonly failedMessageSignal = signal<string | null>(null);

  readonly messages = this.messagesSignal.asReadonly();
  readonly loadingHistory = this.loadingHistorySignal.asReadonly();
  readonly historyError = this.historyErrorSignal.asReadonly();
  readonly sending = this.sendingSignal.asReadonly();
  readonly streamingMessageId = this.streamingMessageIdSignal.asReadonly();
  readonly useStreaming = this.useStreamingSignal.asReadonly();
  readonly sendError = this.sendErrorSignal.asReadonly();
  readonly failedMessage = this.failedMessageSignal.asReadonly();

  readonly showTypingIndicator = computed(
    () => this.sendingSignal() && this.streamingMessageIdSignal() === null
  );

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

    this.chatApi
      .getMessages()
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
    this.failedMessageSignal.set(null);

    this.appendMessage({
      id: this.createLocalId('user'),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    });

    this.dispatch(text);
  }

  retryFailedMessage(): void {
    const pendingText = this.failedMessageSignal();
    if (!pendingText || this.sendingSignal()) {
      return;
    }
    this.sendErrorSignal.set(null);
    this.failedMessageSignal.set(null);
    this.dispatch(pendingText);
  }

  private dispatch(text: string): void {
    this.sendingSignal.set(true);
    this.streamingMessageIdSignal.set(null);

    if (this.useStreamingSignal()) {
      this.sendWithStream(text);
    } else {
      this.sendStandard(text);
    }
  }

  private sendStandard(text: string): void {
    this.chatApi
      .sendMessage(text)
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
          this.sendingSignal.set(false);
          this.failedMessageSignal.set(text);
          this.sendErrorSignal.set(
            extractErrorMessage(err, 'Failed to get a reply. Please retry.')
          );
        },
      });
  }

  private sendWithStream(text: string): void {
    let activeBotId: string | null = null;

    this.chatApi
      .streamMessage(text)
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
                msg.id === targetId ? { ...msg, id: event.id } : msg
              );
              this.persistMessages(updated);
              return updated;
            });
          }
        },
        error: (err: unknown) => {
          if (activeBotId) {
            const partialId = activeBotId;
            this.messagesSignal.update((list) => list.filter((msg) => msg.id !== partialId));
          }
          this.streamingMessageIdSignal.set(null);
          this.sendingSignal.set(false);
          this.failedMessageSignal.set(text);
          this.sendErrorSignal.set(
            extractErrorMessage(err, 'Streaming reply failed. Please retry.')
          );
        },
        complete: () => {
          this.persistMessages(this.messagesSignal());
          this.streamingMessageIdSignal.set(null);
          this.sendingSignal.set(false);
        },
      });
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
    return cached ?? [];
  }

  private persistMessages(messages: ChatMessage[]): void {
    const key = this.getCacheKey();
    if (key) {
      this.storage.setJson(key, messages);
    }
  }

  private createLocalId(prefix: string): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
