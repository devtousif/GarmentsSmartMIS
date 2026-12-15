import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginResponse } from './models';

const KEY = 'smartmis.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<LoginResponse | null>(restore());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly canEditDevices = computed(() => this.hasRole('Admin', 'ME', 'SM', 'Supervisor'));
  readonly canEditNetwork = computed(() => this.hasRole('Admin', 'Network'));
  readonly canEditAgendas = computed(() => this.hasRole('Admin', 'ME', 'SM', 'Network', 'Supervisor'));

  get token(): string | null { return this.session()?.token ?? null; }

  isLoggedIn(): boolean {
    const s = this.session();
    return !!s && new Date(s.expiresAtUtc).getTime() > Date.now();
  }

  login(login: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', { login, password }).pipe(
      tap(res => {
        this.session.set(res);
        try { localStorage.setItem(KEY, JSON.stringify(res)); } catch { /* private mode */ }
      }));
  }

  logout() {
    this.session.set(null);
    try { localStorage.removeItem(KEY); } catch { /* private mode */ }
    void this.router.navigate(['/login']);
  }

  private hasRole(...roles: string[]) { return roles.includes(this.user()?.role ?? ''); }
}

function restore(): LoginResponse | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as LoginResponse | null;
    return s && new Date(s.expiresAtUtc).getTime() > Date.now() ? s : null;
  } catch {
    return null;
  }
}
