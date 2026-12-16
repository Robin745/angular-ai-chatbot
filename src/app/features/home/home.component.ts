import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, OnInit, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '@core/auth/auth.store';
import { ApiEndpoint } from '@core/config/endpoints';
import { HttpService } from '@core/http/http.service';
import { PublicHomeResponse } from '@core/models/api.models';
import { createAsyncResource } from '@core/state/async-resource';
import { niceDate } from '@core/utils/time.util';
import { DawnArtComponent } from '@shared/ui/dawn-art/dawn-art.component';
import { ErrorAlertComponent } from '@shared/ui/error-alert/error-alert.component';
import { AriaIconComponent } from '@shared/ui/icon/aria-icon.component';
import { ThemeToggleComponent } from '@shared/ui/theme-toggle/theme-toggle.component';
import { AriaWordmarkComponent } from '@shared/ui/wordmark/aria-wordmark.component';

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    DawnArtComponent,
    ErrorAlertComponent,
    AriaWordmarkComponent,
    AriaIconComponent,
    ThemeToggleComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  private readonly http = inject(HttpService);
  protected readonly authStore = inject(AuthStore);
  protected readonly formatDate = niceDate;

  protected readonly resource = createAsyncResource(
    () => this.http.get<PublicHomeResponse>(ApiEndpoint.PUBLIC_HOME),
    'Failed to load home page content.'
  );

  private readonly heroHeading = viewChild<ElementRef<HTMLHeadingElement>>('heroHeading');

  constructor() {
    effect(() => {
      if (!this.resource.loading() && this.resource.data()) {
        requestAnimationFrame(() => {
          this.heroHeading()?.nativeElement.focus({ preventScroll: true });
        });
      }
    });
  }

  protected readonly skeletonFeatures = [
    { id: 's1', title: 'Instant answers', description: 'Get a reply in seconds, not hours.' },
    { id: 's2', title: 'Always available', description: 'Aria never sleeps and never gets tired.' },
    { id: 's3', title: 'Private by design', description: 'Your conversations stay yours.' },
    { id: 's4', title: 'Works everywhere', description: 'Use it on your phone, tablet or desktop.' },
  ];

  protected readonly skeletonStats = [
    { label: 'Happy users', value: '12,400+' },
    { label: 'Messages answered', value: '3.2M' },
    { label: 'Avg. response time', value: '1.8s' },
  ];

  protected readonly skeletonAnnouncements = [
    { id: 'sa1', title: 'Streaming replies are now live', date: 'Dec 1, 2026' },
    { id: 'sa2', title: 'New mobile layout', date: 'Nov 18, 2026' },
    { id: 'sa3', title: 'Scheduled maintenance on Dec 20', date: 'Nov 5, 2026' },
  ];

  ngOnInit(): void {
    this.resource.load();
  }
}
