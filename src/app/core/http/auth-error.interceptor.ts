import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthStore } from '../auth/auth.store';
import { isPublicEndpoint } from '../config/api.config';

export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const isPublic = isPublicEndpoint(req.url);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!isPublic && error instanceof HttpErrorResponse && error.status === 401) {
        authStore.handleSessionExpired(router.url);
      }
      return throwError(() => error);
    }),
  );
};
