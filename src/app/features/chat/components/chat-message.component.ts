import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ChatMessage } from '../../../core/models/api.models';

@Component({
  selector: 'app-chat-message',
  templateUrl: './chat-message.component.html',
  styleUrl: './chat-message.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatMessageComponent {
  readonly message = input.required<ChatMessage>();
  readonly streaming = input(false);
  readonly busy = input(false);
  readonly retry = output<string>();
}
