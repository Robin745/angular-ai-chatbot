import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-error-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="trouble" role="alert">
      <div>
        <h2>{{ title() }}</h2>
        <p>{{ message() }}</p>
      </div>
      @if (showRetry()) {
        <button type="button" class="btn small" (click)="retry.emit()">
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
