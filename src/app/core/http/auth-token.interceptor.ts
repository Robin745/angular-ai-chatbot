import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthStore } from '../auth/auth.store';
import { isPublicEndpoint } from '../config/api.config';

export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
  if (isPublicEndpoint(req.url)) {
    return next(req);
  }

  const token = inject(AuthStore).getToken();
  if (!token) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    })
  );
};
