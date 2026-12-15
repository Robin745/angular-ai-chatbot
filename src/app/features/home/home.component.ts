import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/auth.store';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { ErrorAlertComponent } from '../../shared/ui/error-alert/error-alert.component';
import { HomeStore } from './home.store';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe, ErrorAlertComponent, EmptyStateComponent],
  providers: [HomeStore],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent implements OnInit {
  protected readonly store = inject(HomeStore);
  protected readonly authStore = inject(AuthStore);

  ngOnInit(): void {
    this.store.load();
  }
}
