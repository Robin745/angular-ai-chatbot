import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ChatMessage } from '../../../core/models/api.models';
import { ChatMessageComponent } from './chat-message.component';

describe('ChatMessageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatMessageComponent],
    }).compileComponents();
  });

  it('renders user message with .you bubble styling', () => {
    const fixture = TestBed.createComponent(ChatMessageComponent);
    const msg: ChatMessage = {
      id: 'm1',
      role: 'user',
      content: 'Hello Aria!',
      timestamp: '2026-12-15T12:00:00Z',
    };
    fixture.componentRef.setInput('message', msg);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.turn')?.classList.contains('you')).toBe(true);
    expect(el.querySelector('.say p')?.textContent?.trim()).toBe('Hello Aria!');
    expect(el.querySelector('.stream-cursor')).toBeNull();
  });

  it('renders bot message with streaming cursor when streaming is true', () => {
    const fixture = TestBed.createComponent(ChatMessageComponent);
    const msg: ChatMessage = {
      id: 'm2',
      role: 'bot',
      content: 'Streaming reply...',
      timestamp: '2026-12-15T12:00:05Z',
    };
    fixture.componentRef.setInput('message', msg);
    fixture.componentRef.setInput('streaming', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.turn')?.classList.contains('aria')).toBe(true);
    expect(el.querySelector('.stream-cursor')).not.toBeNull();
  });

  it('renders inline retry control when a user message fails and emits its id', () => {
    const fixture = TestBed.createComponent(ChatMessageComponent);
    const retrySpy = vi.fn();
    fixture.componentInstance.retry.subscribe(retrySpy);

    const msg: ChatMessage = {
      id: 'm-fail',
      role: 'user',
      content: 'Stream this please',
      timestamp: '2026-12-15T12:00:10Z',
      status: 'failed',
      errorReason: 'The connection dropped.',
    };
    fixture.componentRef.setInput('message', msg);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.turn')?.classList.contains('failed')).toBe(true);
    const retryBtn = el.querySelector('.fail button') as HTMLButtonElement | null;
    expect(retryBtn?.textContent?.trim()).toBe('Retry');

    retryBtn?.click();
    expect(retrySpy).toHaveBeenCalledWith('m-fail');
  });

  it('renders cut-off reply state and disables retry while busy', () => {
    const fixture = TestBed.createComponent(ChatMessageComponent);
    const msg: ChatMessage = {
      id: 'm-cut',
      role: 'bot',
      content: 'Here is a quick summary: keep your components',
      timestamp: '2026-12-15T12:00:15Z',
      status: 'cut',
    };
    fixture.componentRef.setInput('message', msg);
    fixture.componentRef.setInput('busy', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.fail .why')?.textContent?.trim()).toBe('The reply was cut off.');
    const retryBtn = el.querySelector('.fail button') as HTMLButtonElement | null;
    expect(retryBtn?.disabled).toBe(true);
    expect(retryBtn?.classList.contains('line')).toBe(true);
  });
});
