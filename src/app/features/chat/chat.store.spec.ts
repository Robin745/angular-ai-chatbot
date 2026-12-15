import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ChatApiService } from '../../core/api/chat-api.service';
import { AUTH_USERNAME_KEY, AuthStore } from '../../core/auth/auth.store';
import { ChatStore } from './chat.store';

describe('ChatStore', () => {
  let store: ChatStore;
  let chatApiMock: {
    getMessages: ReturnType<typeof vi.fn>;
    sendMessage: ReturnType<typeof vi.fn>;
    streamMessage: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(AUTH_USERNAME_KEY, 'candidate-unit');

    chatApiMock = {
      getMessages: vi.fn().mockReturnValue(of([])),
      sendMessage: vi.fn(),
      streamMessage: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        ChatStore,
        { provide: ChatApiService, useValue: chatApiMock },
        { provide: AuthStore, useValue: { username: () => 'candidate-unit' } },
      ],
    });

    store = TestBed.inject(ChatStore);
  });

  it('assembles streamed tokens into a single bot message and replaces its id on done', () => {
    chatApiMock.streamMessage.mockReturnValue(
      of(
        { type: 'token', token: 'Hello ' },
        { type: 'token', token: 'world!' },
        { type: 'done', id: 'server-msg-1' }
      )
    );

    store.sendMessage('Hi Aria');

    const msgs = store.messages();
    expect(msgs.length).toBe(2);
    expect(msgs[0].role).toBe('user');
    expect(msgs[0].content).toBe('Hi Aria');
    expect(msgs[1].role).toBe('bot');
    expect(msgs[1].content).toBe('Hello world!');
    expect(msgs[1].id).toBe('server-msg-1');
    expect(store.sending()).toBe(false);
  });

  it('retries a failed message without duplicating the user bubble', () => {
    store.toggleStreamingMode(); // switch to standard POST /api/chat
    chatApiMock.sendMessage.mockReturnValueOnce(throwError(() => new Error('Simulated 500')));

    store.sendMessage('Test retry');
    expect(store.messages().length).toBe(1);
    expect(store.sendError()).toBe('Simulated 500');
    expect(store.failedMessage()).toBe('Test retry');

    chatApiMock.sendMessage.mockReturnValueOnce(of({ reply: 'Recovered reply' }));
    store.retryFailedMessage();

    const msgs = store.messages();
    expect(msgs.length).toBe(2);
    expect(msgs[0].content).toBe('Test retry');
    expect(msgs[1].content).toBe('Recovered reply');
    expect(store.sendError()).toBeNull();
  });

  it('keeps partial text as cut status when streaming fails mid-reply and retries in the same bubble', () => {
    chatApiMock.streamMessage.mockReturnValueOnce(
      new Observable((subscriber) => {
        subscriber.next({ type: 'token', token: 'Here is a partial ' });
        subscriber.error(new Error('Stream interrupted'));
      })
    );

    store.sendMessage('Summarize this');

    const cutMsgs = store.messages();
    expect(cutMsgs.length).toBe(2);
    expect(cutMsgs[1].role).toBe('bot');
    expect(cutMsgs[1].content).toBe('Here is a partial ');
    expect(cutMsgs[1].status).toBe('cut');

    chatApiMock.streamMessage.mockReturnValueOnce(
      of(
        { type: 'token', token: 'Full ' },
        { type: 'token', token: 'summary.' },
        { type: 'done', id: 'recovered-bot-1' }
      )
    );

    store.retryMessage(cutMsgs[1].id);

    const finalMsgs = store.messages();
    expect(finalMsgs.length).toBe(2);
    expect(finalMsgs[1].id).toBe('recovered-bot-1');
    expect(finalMsgs[1].content).toBe('Full summary.');
    expect(finalMsgs[1].status).toBeUndefined();
  });
});
