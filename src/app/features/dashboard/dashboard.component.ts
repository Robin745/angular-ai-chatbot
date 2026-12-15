import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatRelativeTime } from '../../core/utils/time.util';
import { ErrorAlertComponent } from '../../shared/ui/error-alert/error-alert.component';
import { AriaIconComponent } from '../../shared/ui/icon/aria-icon.component';
import { DashboardStore } from './dashboard.store';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DecimalPipe, ErrorAlertComponent, AriaIconComponent],
  providers: [DashboardStore],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  protected readonly store = inject(DashboardStore);
  protected readonly formatWhen = formatRelativeTime;

  protected readonly greetingPrefix = computed(() => {
    const hour = new Date().getHours();
    if (hour > 3 && hour < 12) {
      return 'Good morning';
    }
    if (hour >= 12 && hour < 18) {
      return 'Good afternoon';
    }
    return 'Good evening';
  });

  protected readonly skeletonStats = [
    { label: 'Messages sent', value: '5' },
    { label: 'Bot replies', value: '6' },
    { label: 'Days active', value: '12' },
  ];

  protected readonly skeletonActivity = [
    { id: 'sa1', description: 'Signed in', time: 'Just now' },
    { id: 'sa2', description: 'Started a conversation', time: '59 min ago' },
    { id: 'sa3', description: 'Updated notification preferences', time: 'Yesterday, 1:25 PM' },
    { id: 'sa4', description: 'Signed in from a new device', time: 'Dec 13, 1:25 PM' },
  ];

  ngOnInit(): void {
    this.store.load();
  }

  protected isNumeric(value: number | string): value is number {
    return typeof value === 'number';
  }
}
