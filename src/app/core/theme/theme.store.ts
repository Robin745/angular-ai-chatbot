import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { StorageService } from '../storage/storage.service';

export type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'aria_theme';

@Injectable({
  providedIn: 'root',
})
export class ThemeStore {
  private readonly storage = inject(StorageService);
  private readonly document = inject(DOCUMENT);

  private readonly themeSignal = signal<ThemeMode>(this.resolveInitialTheme());
  readonly theme = this.themeSignal.asReadonly();

  constructor() {
    effect(() => {
      const current = this.themeSignal();
      this.document.documentElement.setAttribute('data-theme', current);
      this.storage.setItem(THEME_STORAGE_KEY, current);
    });
  }

  toggle(): void {
    this.themeSignal.update((current) => (current === 'light' ? 'dark' : 'light'));
  }

  private resolveInitialTheme(): ThemeMode {
    const saved = this.storage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    return 'light';
  }
}
