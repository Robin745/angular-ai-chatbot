import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-alert',
  template: `
    <div class="alert alert-error" role="alert">
      <div class="alert-content">
        <span class="alert-title">{{ title() }}</span>
        <span>{{ message() }}</span>
      </div>
      @if (showRetry()) {
        <button type="button" class="btn btn-secondary btn-sm" (click)="retry.emit()">
          {{ retryLabel() }}
        </button>
      }
    </div>
  `,
})
export class ErrorAlertComponent {
  readonly title = input('Something went wrong');
  readonly message = input.required<string>();
  readonly showRetry = input(true);
  readonly retryLabel = input('Retry');
  readonly retry = output<void>();
}
