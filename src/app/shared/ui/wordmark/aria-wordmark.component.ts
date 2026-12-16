import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-aria-wordmark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="wordmark">
      <svg class="mark" viewBox="0 0 34 16" aria-hidden="true">
        <path d="M1 13H6C12 13 11 3 17 3S22 13 28 13H33" />
        <circle class="sun" cx="17" cy="-4" r="3.6" />
      </svg>
      <span class="brand-name">Aria</span>
    </span>
  `,
  styles: `
    :host {
      display: inline-flex;
    }

    .wordmark {
      display: inline-flex;
      align-items: center;
      gap: var(--s2);
      min-height: var(--tap);
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: var(--accent);
    }

    .mark {
      width: 26px;
      height: 14px;
      flex: none;
      overflow: visible;
      fill: none;
      stroke: currentColor;
      stroke-width: 3;
      stroke-linecap: round;
      margin-top: 5px;
    }

    .sun {
      fill: var(--sun);
      stroke: none;
    }
  `,
})
export class AriaWordmarkComponent {}
