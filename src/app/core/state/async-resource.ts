import { DestroyRef, inject, Signal, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { extractErrorMessage } from '@core/utils/error.util';

export interface AsyncResource<T> {
  readonly loading: Signal<boolean>;
  readonly error: Signal<string | null>;
  readonly data: Signal<T | null>;
  load(): void;
}

/**
 * Signal-based async resource helper for read-only views (loading / error / data).
 * Must be called inside an injection context (e.g. a component field initializer).
 * Automatically cancels any previous in-flight request on reload and cleans up on destroy.
 */
export function createAsyncResource<T>(
  fetcher: () => Observable<T>,
  fallbackError = 'Something went wrong. Please try again.',
): AsyncResource<T> {
  const destroyRef = inject(DestroyRef);
  let activeSub: Subscription | null = null;

  const loadingSignal = signal(true);
  const errorSignal = signal<string | null>(null);
  const dataSignal = signal<T | null>(null);

  destroyRef.onDestroy(() => {
    activeSub?.unsubscribe();
    activeSub = null;
  });

  const load = (): void => {
    activeSub?.unsubscribe();
    loadingSignal.set(true);
    errorSignal.set(null);

    activeSub = fetcher().subscribe({
      next: (response) => {
        dataSignal.set(response);
        loadingSignal.set(false);
      },
      error: (err: unknown) => {
        errorSignal.set(extractErrorMessage(err, fallbackError));
        loadingSignal.set(false);
      },
    });
  };

  return {
    loading: loadingSignal.asReadonly(),
    error: errorSignal.asReadonly(),
    data: dataSignal.asReadonly(),
    load,
  };
}
