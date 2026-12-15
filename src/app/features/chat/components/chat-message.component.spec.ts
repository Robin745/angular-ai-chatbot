import { TestBed } from '@angular/core/testing';
import { ChatMessage } from '../../../core/models/api.models';
import { ChatMessageComponent } from './chat-message.component';

describe('ChatMessageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatMessageComponent],
    }).compileComponents();
  });

  it('renders user message with user role styling', () => {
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
    expect(el.querySelector('.message-row')?.classList.contains('is-user')).toBe(true);
    expect(el.querySelector('.message-text')?.textContent?.trim()).toBe('Hello Aria!');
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
    expect(el.querySelector('.message-row')?.classList.contains('is-bot')).toBe(true);
    expect(el.querySelector('.stream-cursor')).not.toBeNull();
  });
});
