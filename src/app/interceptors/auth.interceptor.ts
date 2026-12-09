import { HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

interface StoredSession {
  token?: string;
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const storedSession = localStorage.getItem('coffeestation_sesion');
  if (!storedSession) return next(request);

  let token: string | undefined;
  try {
    token = (JSON.parse(storedSession) as StoredSession).token;
  } catch {
    localStorage.removeItem('coffeestation_sesion');
  }

  if (!token) return next(request);
  const authenticatedRequest = request.clone({
    setHeaders: { Authorization: `Bearer ${token}` }
  });

  return next(authenticatedRequest).pipe(
    catchError(error => {
      if (error.status !== 401) return throwError(() => error);

      localStorage.removeItem('coffeestation_sesion');
      return next(request);
    })
  );
};
