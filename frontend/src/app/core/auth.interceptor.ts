import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const isLogin = req.url.endsWith('/api/auth/login');

  if (auth.token && !isLogin) req = req.clone({ setHeaders: { Authorization: `Bearer ${auth.token}` } });

  return next(req).pipe(catchError((err: HttpErrorResponse) => {
    if (err.status === 401 && !isLogin) {
      auth.logout();
      toast.error('Session ended. Please sign in again.');
    } else {
      toast.error(describe(err));
    }
    return throwError(() => err);
  }));
};

function describe(err: HttpErrorResponse): string {
  if (err.status === 0 || err.status === 504) return 'Cannot reach the API. Is it running on port 5000?';
  if (err.status === 403) return 'Your role is not allowed to do that.';
  if (err.status === 429) return 'Too many attempts. Wait a minute and try again.';
  const validation = err.error?.errors ? Object.values(err.error.errors).flat().join(' ') : '';
  return validation || err.error?.detail || err.error?.title || `Request failed (${err.status}).`;
}
