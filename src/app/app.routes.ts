import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Aria — AI Assistant',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'login',
    title: 'Log in | Aria',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'dashboard',
    title: 'Dashboard | Aria',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/app-layout/app-layout.component').then((m) => m.AppLayoutComponent),
  },
  {
    path: 'chat',
    title: 'Chat | Aria',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/app-layout/app-layout.component').then((m) => m.AppLayoutComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
