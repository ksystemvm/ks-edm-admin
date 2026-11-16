// src/app/core/interceptors/tenant-context.interceptor.ts
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { StorageService } from '../storage/storage.service';

export const tenantContextInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(StorageService);

  const accessToken = storage.getGlobal<string>('access_token');
  const companyId = storage.activeCompanyId();

  let headers = req.headers;

  if (accessToken) {
    headers = headers.set('Authorization', `Bearer ${accessToken}`);
  }

  if (companyId !== null) {
    headers = headers.set('x-company-id', String(companyId));
  }

  return next(req.clone({ headers }));
};