import { Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-chat-composer',
  imports: [FormsModule],
  templateUrl: './chat-composer.component.html',
  styleUrl: './chat-composer.component.css',
})
export class ChatComposerComponent {
  readonly disabled = input(false);
  readonly send = output<string>();

  private readonly inputRef = viewChild<ElementRef<HTMLTextAreaElement>>('composerInput');
  protected readonly draft = signal('');

  protected readonly canSend = computed(
    () => !this.disabled() && this.draft().trim().length > 0
  );

  focus(): void {
    requestAnimationFrame(() => {
      this.inputRef()?.nativeElement.focus();
    });
  }

  protected onDraftChange(value: string): void {
    this.draft.set(value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.onSubmit();
    }
  }

  protected onSubmit(): void {
    const text = this.draft().trim();
    if (!text || this.disabled()) {
      return;
    }
    this.draft.set('');
    this.send.emit(text);
  }
}
