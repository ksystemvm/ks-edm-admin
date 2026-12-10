import { InjectionToken } from '@angular/core';

export interface StorageConfig {
  appPrefix: string;
  appVersion: string;
}

export interface StorageEnvelope<T> {
  value: T;
  updatedAt: number;
  expiresAt?: number;
}

export const DEFAULT_STORAGE_CONFIG: StorageConfig = {
  appPrefix: 'KS_EDM_ADMIN',
  appVersion: 'v1.0.0',
};

export const STORAGE_CONFIG = new InjectionToken<StorageConfig>('STORAGE_CONFIG', {
  providedIn: 'root',
  factory: () => DEFAULT_STORAGE_CONFIG,
});