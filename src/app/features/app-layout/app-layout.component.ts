import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthStore } from '../../core/auth/auth.store';
import { ThemeToggleComponent } from '../../shared/ui/theme-toggle/theme-toggle.component';
import { AriaWordmarkComponent } from '../../shared/ui/wordmark/aria-wordmark.component';
import { DashboardComponent } from '../dashboard/dashboard.component';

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
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly authStore = inject(AuthStore);

  private readonly dashboard = viewChild(DashboardComponent);
  protected readonly chatOpen = signal(this.readChatOpenFromRoute());

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        const wasChat = this.chatOpen();
        const nowChat = this.readChatOpenFromRoute();
        this.chatOpen.set(nowChat);
        if (wasChat && !nowChat) {
          this.dashboard()?.focusLaunch();
        }
      });
  }

  protected openChat(): void {
    void this.router.navigate(['/chat']);
  }

  protected onLogout(): void {
    this.authStore.logout();
  }

  private readChatOpenFromRoute(): boolean {
    return this.route.snapshot.firstChild?.data['chatOpen'] === true;
  }
}
