import { Component, OnDestroy, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { MisLiveService } from '../core/mis-live.service';
import { TranslationService } from '../core/translation.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="sticky top-0 z-30 bg-slate-900 text-white">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <a routerLink="/dashboard" class="flex items-center shrink-0 h-9 w-48 overflow-hidden rounded-lg">
        <img src="assets/logo-dark.png" alt="Garments Smart MIS" class="w-full h-full object-cover scale-100 select-none" />
        </a>

        <nav class="flex flex-wrap gap-1">
          @for (item of nav; track item.path) {
            <a [routerLink]="item.path" routerLinkActive="bg-indigo-600 text-white"
               class="rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-700">{{ i18n.t(item.label) }}</a>
          }
        </nav>
        <div class="ml-auto flex items-center gap-3 text-sm">
          <span class="badge" [class]="live.connected() ? 'bg-emerald-500' : 'bg-rose-500'">
            ● {{ i18n.t(live.connected() ? 'live' : 'offline') }}
          </span>
          <button class="btn border border-slate-600" (click)="i18n.toggle()">
            {{ i18n.lang() === 'en' ? 'বাং' : 'EN' }}
          </button>
          <span class="text-slate-300">{{ auth.user()?.employeeId }} · {{ auth.user()?.role }}</span>
          <button class="btn border border-slate-600" (click)="auth.logout()">{{ i18n.t('signOut') }}</button>
        </div>
      </div>
    </header>
    <main class="mx-auto max-w-7xl p-4"><router-outlet /></main>
  `
})
export class ShellComponent implements OnDestroy {
  readonly auth = inject(AuthService);
  readonly live = inject(MisLiveService);
  readonly i18n = inject(TranslationService);

  readonly nav = [
    { path: '/dashboard', label: 'dashboard' },
    { path: '/devices', label: 'devices' },
    { path: '/network', label: 'network' },
    { path: '/team', label: 'team' }
  ] as const;

  constructor() { this.live.connect(); }
  ngOnDestroy() { this.live.disconnect(); }
}
