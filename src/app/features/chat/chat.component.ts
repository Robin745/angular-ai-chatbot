import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { formatTimeStamp, shouldShowTimeDivider } from '@core/utils/time.util';
import { ErrorAlertComponent } from '@shared/ui/error-alert/error-alert.component';
import { ChatStore } from './chat.store';
import { ChatComposerComponent } from './components/chat-composer/chat-composer.component';
import { ChatMessageComponent } from './components/chat-message/chat-message.component';
import { TypingIndicatorComponent } from './components/typing-indicator/typing-indicator.component';

@Component({
  selector: 'app-chat',
  imports: [ChatMessageComponent, TypingIndicatorComponent, ChatComposerComponent, ErrorAlertComponent],
  providers: [ChatStore],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'onClose()',
  },
})
export class ChatComponent implements OnInit {
  private readonly router = inject(Router);
  protected readonly store = inject(ChatStore);

  private readonly messageList = viewChild<ElementRef<HTMLDivElement>>('messageList');
  private readonly chatTitle = viewChild<ElementRef<HTMLHeadingElement>>('chatTitle');
  private readonly composer = viewChild(ChatComposerComponent);

  protected readonly showLatestButton = signal(false);
  protected readonly formatStamp = formatTimeStamp;
  protected readonly shouldShowDivider = shouldShowTimeDivider;

  protected readonly starterPrompts = ['What can you do?', 'Give me a quick summary', 'Just say hello'];

  protected readonly skeletonMessages = [
    { id: 'sk1', role: 'bot' as const, content: "Hi! I'm your assistant. How can I help today?" },
    { id: 'sk2', role: 'user' as const, content: 'Hello! Can you tell me what you can do?' },
    {
      id: 'sk3',
      role: 'bot' as const,
      content: 'I can answer questions, summarize notes, and stream replies word by word.',
    },
    { id: 'sk4', role: 'user' as const, content: 'Stream this please' },
  ];

  private wasSending = false;
  private stickToBottom = true;

  constructor() {
    effect(() => {
      this.store.messages();
      const sending = this.store.sending();

      this.scrollToBottomIfPinned();

      if (this.wasSending && !sending && !this.store.sendError()) {
        this.focusComposerIfDesktop();
      }
      this.wasSending = sending;
    });
  }

  ngOnInit(): void {
    this.store.init();
    this.focusInitialTarget();
  }

  protected onClose(): void {
    void this.router.navigate(['/dashboard']);
  }

  protected onSend(text: string): void {
    this.stickToBottom = true;
    this.store.sendMessage(text);
  }

  protected onScroll(): void {
    this.updateScrollState();
  }

  protected jumpToLatest(): void {
    const el = this.messageList()?.nativeElement;
    if (!el) {
      return;
    }
    this.stickToBottom = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
    this.showLatestButton.set(false);
    this.focusComposerIfDesktop();
  }

  protected onStarterPrompt(prompt: string): void {
    this.onSend(prompt);
    this.focusComposerIfDesktop();
  }

  private scrollToBottomIfPinned(): void {
    requestAnimationFrame(() => {
      const el = this.messageList()?.nativeElement;
      if (!el) {
        return;
      }
      if (this.stickToBottom) {
        el.scrollTop = el.scrollHeight;
      }
      this.updateScrollState();
    });
  }

  private updateScrollState(): void {
    const el = this.messageList()?.nativeElement;
    if (!el || this.store.messages().length === 0) {
      this.stickToBottom = true;
      this.showLatestButton.set(false);
      return;
    }
    const nearEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    this.stickToBottom = nearEnd;
    this.showLatestButton.set(!nearEnd);
  }

  private focusInitialTarget(): void {
    requestAnimationFrame(() => {
      if (this.isDesktopPointer()) {
        this.composer()?.focus();
      } else {
        this.chatTitle()?.nativeElement.focus({ preventScroll: true });
      }
    });
  }

  private focusComposerIfDesktop(): void {
    if (this.isDesktopPointer()) {
      this.composer()?.focus();
    }
  }

  private isDesktopPointer(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.innerWidth >= 700 && !window.matchMedia?.('(pointer: coarse)').matches;
  }
}
