import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthStore } from '@core/auth/auth.store';
import { DashboardComponent } from '@features/dashboard/dashboard.component';
import { ThemeToggleComponent } from '@shared/ui/theme-toggle/theme-toggle.component';
import { AriaWordmarkComponent } from '@shared/ui/wordmark/aria-wordmark.component';

@Component({
  selector: 'app-layout',
  imports: [
    RouterLink,
    RouterOutlet,
    AriaWordmarkComponent,
    ThemeToggleComponent,
    DashboardComponent,
  ],
  templateUrl: './app-layout.component.html',
  styleUrl: './app-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppLayoutComponent {
  private readonly router = inject(Router);
  protected readonly authStore = inject(AuthStore);

  private readonly dashboard = viewChild(DashboardComponent);
  protected readonly chatOpen = signal(false);

  protected onChatActivate(): void {
    this.chatOpen.set(true);
  }

  protected onChatDeactivate(): void {
    this.chatOpen.set(false);
    this.dashboard()?.focusLaunch();
  }

  protected openChat(): void {
    void this.router.navigate(['/chat']);
  }

  protected onLogout(): void {
    this.authStore.logout();
  }
}
