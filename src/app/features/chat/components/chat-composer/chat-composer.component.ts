import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-chat-composer',
  imports: [FormsModule],
  templateUrl: './chat-composer.component.html',
  styleUrl: './chat-composer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatComposerComponent {
  readonly busy = input(false);
  readonly disabled = input(false);
  readonly showLatest = input(false);

  readonly send = output<string>();
  readonly jumpLatest = output<void>();

  private readonly inputRef = viewChild<ElementRef<HTMLTextAreaElement>>('composerInput');
  protected readonly draft = signal('');

  protected readonly canSend = computed(() => !this.busy() && !this.disabled() && this.draft().trim().length > 0);

  focus(): void {
    requestAnimationFrame(() => {
      this.inputRef()?.nativeElement.focus({ preventScroll: true });
    });
  }

  protected onDraftChange(value: string): void {
    this.draft.set(value);
    this.autoResize();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.onSubmit();
    }
  }

  protected onSubmit(): void {
    const text = this.draft().trim();
    if (!text || this.busy() || this.disabled()) {
      return;
    }
    this.draft.set('');
    this.resetHeight();
    this.send.emit(text);

    if (this.isTouchOrMobile()) {
      this.inputRef()?.nativeElement.blur();
    } else {
      this.focus();
    }
  }

  private isTouchOrMobile(): boolean {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.innerWidth < 700 || Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  }

  private autoResize(): void {
    const el = this.inputRef()?.nativeElement;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    el.style.height = `${Math.min(148, el.scrollHeight + 3)}px`;
    el.style.overflowY = el.scrollHeight > 148 ? 'auto' : 'hidden';
  }

  private resetHeight(): void {
    const el = this.inputRef()?.nativeElement;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    el.style.overflowY = 'hidden';
  }
}
