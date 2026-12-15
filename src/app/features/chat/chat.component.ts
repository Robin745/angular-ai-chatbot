import { Component, effect, ElementRef, inject, OnInit, viewChild } from '@angular/core';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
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
    EmptyStateComponent,
  ],
  providers: [ChatStore],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.css',
})
export class ChatComponent implements OnInit {
  protected readonly store = inject(ChatStore);

  private readonly messageList = viewChild<ElementRef<HTMLDivElement>>('messageList');
  private readonly composer = viewChild(ChatComposerComponent);

  private wasSending = false;

  constructor() {
    effect(() => {
      this.store.messages();
      const sending = this.store.sending();

      this.scrollToBottom();

      if (this.wasSending && !sending && !this.store.sendError()) {
        this.composer()?.focus();
      }
      this.wasSending = sending;
    });
  }

  ngOnInit(): void {
    this.store.init();
  }

  private scrollToBottom(): void {
    requestAnimationFrame(() => {
      const container = this.messageList()?.nativeElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }
}
