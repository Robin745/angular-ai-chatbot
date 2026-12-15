import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { ChatMessage } from '../../../core/models/api.models';

@Component({
  selector: 'app-chat-message',
  imports: [DatePipe],
  templateUrl: './chat-message.component.html',
  styleUrl: './chat-message.component.css',
})
export class ChatMessageComponent {
  readonly message = input.required<ChatMessage>();
  readonly streaming = input(false);
}
