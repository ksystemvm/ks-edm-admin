import { HttpContextToken } from '@angular/common/http';

/** Token de contexto para omitir cabeceras JWT / x-company-id en endpoints públicos */
export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);

export type UserRole = 'ADMIN' | 'SUPERVISOR' | 'SELLER';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_superuser: boolean;
  is_active: boolean;
}

export interface UserCompanyMembership {
  id: number;
  name: string;
  tax_id?: string;
  email?: string;
  phone?: string;
  address?: string;
  is_active: boolean;
  /** Rol asignado al usuario dentro de esta empresa específica */
  current_role?: UserRole;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface TokenPair {
  access: string;
  refresh: string;
}

/** Estructura estándar envuelta por CustomJSONRenderer en Django REST Framework */
export interface ApiResponse<T> {
  success?: boolean;
  status_code?: number;
  message?: string;
  data: T;
}