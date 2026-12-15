import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { TranslationService } from '../core/translation.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-slate-900 p-4">
      <div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div class="mb-6 flex items-start justify-between gap-3">
          <img src="assets/logo-light.png" alt="Garments Smart MIS" class="h-24 w-auto max-w-[280px] object-contain select-none"  />
          <button type="button" class="btn-ghost" (click)="i18n.toggle()">{{ i18n.lang() === 'en' ? 'বাং' : 'EN' }}</button>
        </div>
        <form (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label class="label" for="login">{{ i18n.t('loginId') }}</label>
            <input id="login" name="login" class="input" [(ngModel)]="login" placeholder="20530001" autocomplete="username" required />
          </div>
          <div>
            <label class="label" for="password">{{ i18n.t('password') }}</label>
            <input id="password" name="password" type="password" class="input" [(ngModel)]="password" autocomplete="current-password" required />
          </div>
          <button type="submit" class="btn-primary w-full py-2.5" [disabled]="busy() || !login || !password">
            {{ i18n.t('signIn') }}
          </button>
        </form>
        <!-- <p class="label mt-6">{{ i18n.t('demo') }}</p>
        <div class="grid grid-cols-2 gap-2">
          @for (d of demos; track d.id) {
            <button type="button" class="btn-ghost rounded-full" [disabled]="busy()" (click)="demo(d.id)">{{ d.id }} {{ d.name }}</button>
          }
        </div> -->
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly i18n = inject(TranslationService);

  login = '';
  password = '';
  readonly busy = signal(false);
  readonly demos = [
    // { id: '20530001', name: 'Admin' },
    // { id: '20530002', name: 'ME-KSI-21' },
    // { id: '20530003', name: 'SM Team' },
    // { id: '20530004', name: 'Network' }
  ];

  demo(id: string) {
    this.login = id;
    this.password = 'Admin@123';   // demo accounts only: remove these pills before production
    this.submit();
  }

  submit() {
    this.busy.set(true);
    this.auth.login(this.login.trim(), this.password).subscribe({
      next: () => void this.router.navigate(['/dashboard']),
      error: () => this.busy.set(false)
    });
  }
}
