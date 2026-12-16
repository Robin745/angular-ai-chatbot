import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-typing-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="turn aria typing" role="status" aria-live="polite">
      <span class="hum" aria-hidden="true"><i></i><i></i><i></i></span>
      <span>Aria is answering</span>
    </div>
  `,
  styles: `
    .turn {
      margin-top: var(--s3);
      width: fit-content;
      max-width: 88%;
      border-radius: var(--radius-l);
      border-bottom-left-radius: 3px;
    }

    .typing {
      display: flex;
      align-items: center;
      gap: var(--s3);
      color: var(--ink-soft);
      font-size: var(--t-small);
      padding: 12px 14px;
      background: var(--bubble);
    }

    .typing .hum {
      color: var(--accent);
    }
  `,
})
export class TypingIndicatorComponent {}
