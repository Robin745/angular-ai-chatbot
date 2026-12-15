import { Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { AuthStore } from '../../core/auth/auth.store';
import { ThemeToggleComponent } from '../../shared/ui/theme-toggle/theme-toggle.component';
import { AriaWordmarkComponent } from '../../shared/ui/wordmark/aria-wordmark.component';
import { ChatComponent } from '../chat/chat.component';
import { DashboardComponent } from '../dashboard/dashboard.component';

@Component({
  selector: 'app-layout',
  imports: [
    RouterLink,
    AriaWordmarkComponent,
    ThemeToggleComponent,
    DashboardComponent,
    ChatComponent,
  ],
  templateUrl: './app-layout.component.html',
  styleUrl: './app-layout.component.css',
})
export class AppLayoutComponent {
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authStore = inject(AuthStore);

  private readonly dashboard = viewChild(DashboardComponent);
  protected readonly chatOpen = signal(this.isChatUrl(this.router.url));

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        const wasChat = this.chatOpen();
        const nowChat = this.isChatUrl(event.urlAfterRedirects);
        this.chatOpen.set(nowChat);
        if (wasChat && !nowChat) {
          this.dashboard()?.focusLaunch();
        }
      });
  }

  protected openChat(): void {
    void this.router.navigate(['/chat']);
  }

  protected closeChat(): void {
    void this.router.navigate(['/dashboard']);
  }

  protected onLogout(): void {
    this.authStore.logout();
  }

  private isChatUrl(url: string): boolean {
    return url.split('?')[0].startsWith('/chat');
  }
}
