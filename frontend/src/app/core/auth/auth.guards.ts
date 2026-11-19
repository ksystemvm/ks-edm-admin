import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { UserRole } from './auth.models';

/**
 * Permite el acceso solo a usuarios autenticados.
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.isAuthenticated()
    ? true
    : router.createUrlTree(['/auth/login']);
};

/**
 * Evita que un usuario ya autenticado regrese a /auth/login.
 */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return true;
  }

  return auth.activeCompanyId() !== null
    ? router.createUrlTree(['/dashboard'])
    : router.createUrlTree(['/auth/select-company']);
};

/**
 * Exige que exista una empresa activa seleccionada (cabecera x-company-id).
 */
export const companyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/auth/login']);
  }

  return auth.activeCompanyId() !== null
    ? true
    : router.createUrlTree(['/auth/select-company']);
};

/**
 * Restringe el acceso según los roles permitidos en la empresa activa.
 */
export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);

    const role = auth.currentRole();
    if (role && allowedRoles.includes(role)) {
      return true;
    }

    return router.createUrlTree(['/dashboard']);
  };
};