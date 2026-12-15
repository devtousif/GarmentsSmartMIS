import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from './core/auth.service';

const authGuard: CanActivateFn = () =>
  inject(AuthService).isLoggedIn() || inject(Router).createUrlTree(['/login']);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', loadComponent: () => import('./features/login.component').then(m => m.LoginComponent) },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell.component').then(m => m.ShellComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/executive-dashboard.component').then(m => m.ExecutiveDashboardComponent) },
      { path: 'devices', loadComponent: () => import('./features/device-manager.component').then(m => m.DeviceManagerComponent) },
      { path: 'network', loadComponent: () => import('./features/network-monitor.component').then(m => m.NetworkMonitorComponent) },
      { path: 'team', loadComponent: () => import('./features/team-collaboration.component').then(m => m.TeamCollaborationComponent) }
    ]
  },
  { path: '**', redirectTo: 'login' }
];
