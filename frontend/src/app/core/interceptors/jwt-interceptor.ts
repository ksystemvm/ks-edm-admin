// frontend\src\app\core\interceptors\jwt-interceptor.ts

import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';


export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }
  
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      console.error("Interceptor", error);
      if (error.status === 401) {
        console.warn('Sesión expirada o token inválido. Redirigiendo al login...');
        authService.logout();
        router.navigate(['/login']);
      }
      return throwError(() => error); 
    })
  )

};
