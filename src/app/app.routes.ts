import { Routes } from '@angular/router';
import { AppShellComponent } from './app-shell/app-shell.component';
import { authGuard } from './auth/auth-guard';
import { guestGuard } from './auth/guest-guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    component: AppShellComponent,
    children: [
      {
        path: '',
        loadComponent: () => import('./home/home.component').then((m) => m.HomeComponent),
      },
    ],
  },
  {
    path: 'auth/register',
    loadComponent: () =>
      import('./auth/register/register.component').then((m) => m.RegisterComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'auth/login',
    loadComponent: () => import('./auth/login/login.component').then((m) => m.LoginComponent),
    canActivate: [guestGuard],
  },
  {
    path: 'game',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./game/daily-game/daily-game.component').then((m) => m.DailyGameComponent),
      },
    ],
  },
  {
    path: 'history',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      {
        path: ':id',
        loadComponent: () =>
          import('./history/history-detail/history-detail.component').then(
            (m) => m.HistoryDetailComponent,
          ),
      },
      {
        path: '',
        loadComponent: () =>
          import('./history/history/history.component').then((m) => m.HistoryComponent),
      },
    ],
  },
  {
    path: 'leaderboard',
    component: AppShellComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./leaderboard/leaderboard/leaderboard.component').then(
            (m) => m.LeaderboardComponent,
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'game',
  },
];
