import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AUTH_USERNAME_KEY, AuthStore } from '@core/auth/auth.store';
import { HttpService } from '@core/http/http.service';
import { SseClient } from '@core/http/sse-client.service';
import { ChatStore } from './chat.store';

describe('ChatStore', () => {
  let store: ChatStore;
  let apiMock: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    buildUrl: ReturnType<typeof vi.fn>;
  };
  let sseMock: {
    postStream: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(AUTH_USERNAME_KEY, 'candidate-unit');

    apiMock = {
      get: vi.fn().mockReturnValue(of([])),
      post: vi.fn(),
      buildUrl: vi.fn((ep: string) => `https://api.test${ep}`),
    };
    sseMock = {
      postStream: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        ChatStore,
        { provide: HttpService, useValue: apiMock },
        { provide: SseClient, useValue: sseMock },
        { provide: AuthStore, useValue: { username: () => 'candidate-unit' } },
      ],
    });

    store = TestBed.inject(ChatStore);
  });

  it('assembles streamed tokens into a single bot message and replaces its id on done', () => {
    sseMock.postStream.mockReturnValue(
      of(
        { event: 'token', data: JSON.stringify({ token: 'Hello ' }) },
        { event: 'token', data: JSON.stringify({ token: 'world!' }) },
        { event: 'done', data: JSON.stringify({ id: 'server-msg-1' }) }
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
    apiMock.post.mockReturnValueOnce(throwError(() => new Error('Simulated 500')));

    store.sendMessage('Test retry');
    expect(store.messages().length).toBe(1);
    expect(store.messages()[0].status).toBe('failed');
    expect(store.sendError()).toBe('Simulated 500');

    apiMock.post.mockReturnValueOnce(of({ reply: 'Recovered reply' }));
    store.retryMessage(store.messages()[0].id);

    const msgs = store.messages();
    expect(msgs.length).toBe(2);
    expect(msgs[0].content).toBe('Test retry');
    expect(msgs[1].content).toBe('Recovered reply');
    expect(store.sendError()).toBeNull();
  });

  it('keeps partial text as cut status when streaming fails mid-reply and retries in the same bubble', () => {
    sseMock.postStream.mockReturnValueOnce(
      new Observable((subscriber) => {
        subscriber.next({ event: 'token', data: JSON.stringify({ token: 'Here is a partial ' }) });
        subscriber.error(new Error('Stream interrupted'));
      })
    );

    store.sendMessage('Summarize this');

    const cutMsgs = store.messages();
    expect(cutMsgs.length).toBe(2);
    expect(cutMsgs[1].role).toBe('bot');
    expect(cutMsgs[1].content).toBe('Here is a partial ');
    expect(cutMsgs[1].status).toBe('cut');

    sseMock.postStream.mockReturnValueOnce(
      of(
        { event: 'token', data: JSON.stringify({ token: 'Full ' }) },
        { event: 'token', data: JSON.stringify({ token: 'summary.' }) },
        { event: 'done', data: JSON.stringify({ id: 'recovered-bot-1' }) }
      )
    );

    store.retryMessage(cutMsgs[1].id);

    const finalMsgs = store.messages();
    expect(finalMsgs.length).toBe(2);
    expect(finalMsgs[1].id).toBe('recovered-bot-1');
    expect(finalMsgs[1].content).toBe('Full summary.');
    expect(finalMsgs[1].status).toBeUndefined();
  });

  it('cancels previous in-flight history request when loadHistory() is called again', () => {
    const first$ = new Subject<unknown[]>();
    const second$ = new Subject<unknown[]>();

    apiMock.get.mockReturnValueOnce(first$).mockReturnValueOnce(second$);

    store.loadHistory();
    expect(first$.observed).toBe(true);

    store.loadHistory();
    expect(first$.observed).toBe(false);
    expect(second$.observed).toBe(true);
  });
});
