import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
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
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/app-layout/app-layout.component').then((m) => m.AppLayoutComponent),
    children: [
      {
        path: 'dashboard',
        title: 'Dashboard | Aria',
        data: { chatOpen: false },
        children: [],
      },
      {
        path: 'chat',
        title: 'Chat | Aria',
        data: { chatOpen: true },
        loadComponent: () =>
          import('./features/chat/chat.component').then((m) => m.ChatComponent),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
