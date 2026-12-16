import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-aria-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="icon" [class.tint]="variant() === 'tint'" viewBox="0 0 24 24" aria-hidden="true">
      @switch (name()) {
        @case ('bolt') {
          <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
        }
        @case ('clock') {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        }
        @case ('lock') {
          <rect x="4.5" y="10.5" width="15" height="10.5" rx="2" />
          <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
        }
        @case ('devices') {
          <path
            d="M11 18H3.5A1.5 1.5 0 0 1 2 16.5V5.5A1.5 1.5 0 0 1 3.5 4h15A1.5 1.5 0 0 1 20 5.5V7M7 21h4"
          />
          <rect x="15" y="10" width="7" height="11" rx="1.5" />
        }
        @case ('login') {
          <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M4 12h11M11 8l4 4-4 4" />
        }
        @case ('chat') {
          <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4a2 2 0 0 1-2-2z" />
        }
        @case ('settings') {
          <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
          <circle cx="16" cy="7" r="2.6" />
          <circle cx="8" cy="17" r="2.6" />
        }
        @default {
          <circle cx="12" cy="12" r="4" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }

    .icon.tint {
      width: 40px;
      height: 40px;
      padding: 9px;
      background: var(--tint);
      stroke: var(--accent);
    }
  `,
})
export class AriaIconComponent {
  readonly name = input.required<string>();
  readonly variant = input<'sun' | 'tint'>('sun');
}
