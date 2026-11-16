import { InjectionToken } from '@angular/core';

export interface StorageConfig {
  /** Identificador único de la app en cPanel (ej. 'ks_edm_rental') */
  appPrefix: string;
  /** Versión del esquema para invalidar datos obsoletos en nuevos despliegues */
  version: string;
}

export interface StorageEnvelope<T> {
  value: T;
  updatedAt: number;
  expiresAt?: number;
}

export const DEFAULT_STORAGE_CONFIG: StorageConfig = {
  appPrefix: 'KS_EDM_ADMIN',
  version: 'v1',
};

export const STORAGE_CONFIG = new InjectionToken<StorageConfig>('STORAGE_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_STORAGE_CONFIG,
});