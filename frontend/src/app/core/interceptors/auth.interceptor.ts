import {
  HttpErrorResponse,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  catchError,
  filter,
  switchMap,
  take,
  throwError,
} from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { SKIP_AUTH } from '../auth/auth.models';
import { StorageService } from '../storage/storage.service';

/** Estado compartido a nivel de módulo para serializar el refresco de tokens concurrentes */
let isRefreshingToken = false;
const refreshedTokenSubject = new BehaviorSubject<string | null>(null);

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
) => {
  // Omitir endpoints públicos (login, refresh)
  if (req.context.get(SKIP_AUTH)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const storage = inject(StorageService);

  const authReq = attachContextHeaders(
    req,
    authService.getAccessToken(),
    storage.activeCompanyId()
  );

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        return handle401Error(authReq, next, authService, storage);
      }
      return throwError(() => error);
    })
  );
};

function attachContextHeaders(
  req: HttpRequest<unknown>,
  accessToken: string | null,
  companyId: number | null
): HttpRequest<unknown> {
  let headers = req.headers;

  if (accessToken) {
    headers = headers.set('Authorization', `Bearer ${accessToken}`);
  }

  if (companyId !== null && !headers.has('x-company-id')) {
    headers = headers.set('x-company-id', String(companyId));
  }

  return req.clone({ headers });
}

function handle401Error(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  authService: AuthService,
  storage: StorageService
): Observable<any> {
  if (!isRefreshingToken) {
    isRefreshingToken = true;
    refreshedTokenSubject.next(null);

    return authService.refreshAccessToken().pipe(
      switchMap((newAccessToken) => {
        isRefreshingToken = false;
        refreshedTokenSubject.next(newAccessToken);

        const retryReq = attachContextHeaders(
          req,
          newAccessToken,
          storage.activeCompanyId()
        );
        return next(retryReq);
      }),
      catchError((refreshErr) => {
        isRefreshingToken = false;
        authService.logout(true);
        return throwError(() => refreshErr);
      })
    );
  }

  // Encolar peticiones concurrentes mientras finaliza la renovación en curso
  return refreshedTokenSubject.pipe(
    filter((token): token is string => token !== null),
    take(1),
    switchMap((newAccessToken) => {
      const retryReq = attachContextHeaders(
        req,
        newAccessToken,
        storage.activeCompanyId()
      );
      return next(retryReq);
    })
  );
}