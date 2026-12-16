import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { formatTimeStamp, shouldShowTimeDivider } from '../../core/utils/time.util';
import { ErrorAlertComponent } from '../../shared/ui/error-alert/error-alert.component';
import { ChatStore } from './chat.store';
import { ChatComposerComponent } from './components/chat-composer.component';
import { ChatMessageComponent } from './components/chat-message.component';
import { TypingIndicatorComponent } from './components/typing-indicator.component';

@Component({
  selector: 'app-chat',
  imports: [
    ChatMessageComponent,
    TypingIndicatorComponent,
    ChatComposerComponent,
    ErrorAlertComponent,
  ],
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
  readonly closeChat = output<void>();

  private readonly messageList = viewChild<ElementRef<HTMLDivElement>>('messageList');
  private readonly chatTitle = viewChild<ElementRef<HTMLHeadingElement>>('chatTitle');
  private readonly composer = viewChild(ChatComposerComponent);

  protected readonly showLatestButton = signal(false);
  protected readonly formatStamp = formatTimeStamp;
  protected readonly shouldShowDivider = shouldShowTimeDivider;

  protected readonly starterPrompts = [
    'What can you do?',
    'Give me a quick summary',
    'Just say hello',
  ];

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

  constructor() {
    effect(() => {
      this.store.messages();
      const sending = this.store.sending();

      this.scrollToBottomIfNearEnd();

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
    this.closeChat.emit();
    void this.router.navigate(['/dashboard']);
  }

  protected onScroll(): void {
    this.updateLatestButtonVisibility();
  }

  protected jumpToLatest(): void {
    const el = this.messageList()?.nativeElement;
    if (!el) {
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
    this.showLatestButton.set(false);
    this.focusComposerIfDesktop();
  }

  protected onStarterPrompt(prompt: string): void {
    this.store.sendMessage(prompt);
    this.focusComposerIfDesktop();
  }

  private scrollToBottomIfNearEnd(): void {
    requestAnimationFrame(() => {
      const el = this.messageList()?.nativeElement;
      if (!el) {
        return;
      }
      el.scrollTop = el.scrollHeight;
      this.updateLatestButtonVisibility();
    });
  }

  private updateLatestButtonVisibility(): void {
    const el = this.messageList()?.nativeElement;
    if (!el || this.store.messages().length === 0) {
      this.showLatestButton.set(false);
      return;
    }
    const nearEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    this.showLatestButton.set(!nearEnd);
  }

  private focusInitialTarget(): void {
    requestAnimationFrame(() => {
      if (typeof window !== 'undefined' && window.innerWidth < 700) {
        this.chatTitle()?.nativeElement.focus({ preventScroll: true });
      } else {
        this.composer()?.focus();
      }
    });
  }

  private focusComposerIfDesktop(): void {
    if (typeof window !== 'undefined' && window.innerWidth >= 700) {
      this.composer()?.focus();
    }
  }
}
