import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HomeApiService } from '../../core/api/home-api.service';
import { PublicHomeResponse } from '../../core/models/api.models';
import { extractErrorMessage } from '../../core/utils/error.util';

@Injectable()
export class HomeStore {
  private readonly homeApi = inject(HomeApiService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly loadingSignal = signal(true);
  private readonly errorSignal = signal<string | null>(null);
  private readonly dataSignal = signal<PublicHomeResponse | null>(null);

  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly data = this.dataSignal.asReadonly();

  load(): void {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    this.homeApi
      .getPublicHome()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.dataSignal.set(response);
          this.loadingSignal.set(false);
        },
        error: (err: unknown) => {
          this.errorSignal.set(extractErrorMessage(err, 'Failed to load home page content.'));
          this.loadingSignal.set(false);
        },
      });
  }
}
