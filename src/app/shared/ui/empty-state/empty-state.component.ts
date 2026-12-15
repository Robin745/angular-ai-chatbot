import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty-state">
      <p class="empty-title">{{ title() }}</p>
      @if (description(); as desc) {
        <p class="empty-description">{{ desc }}</p>
      }
      <ng-content />
    </div>
  `,
  styles: `
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 0.5rem;
      padding: 2rem 1rem;
    }

    .empty-title {
      margin: 0;
      font-weight: 600;
      color: var(--color-text);
    }

    .empty-description {
      margin: 0;
      max-inline-size: 24rem;
      font-size: 0.9375rem;
      color: var(--color-text-muted);
    }
  `,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
}
