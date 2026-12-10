import {
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  Signal,
  WritableSignal,
  computed,
  inject,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { STORAGE_CONFIG, StorageEnvelope } from './storage.models';

interface SignalRegistryEntry<T> {
  sig: WritableSignal<T>;
  defaultValue: T;
}

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly config = inject(STORAGE_CONFIG);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly ACTIVE_COMPANY_KEY = 'active_company_id';

  /** Registro interno de Signals vinculados a claves de LocalStorage para modo Zoneless */
  private readonly signalRegistry = new Map<string, SignalRegistryEntry<unknown>>();

  /** Señal reactiva con el ID de la empresa activa */
  private readonly _activeCompanyId = signal<number | null>(this.loadInitialCompanyId());
  readonly activeCompanyId: Signal<number | null> = this._activeCompanyId.asReadonly();
  readonly hasActiveCompany = computed(() => this._activeCompanyId() !== null);

  constructor() {
    if (this.isBrowser) {
      this.purgeExpired();
      this.listenCrossTabChanges();
    }
  }

  // ===========================================================================
  // GESTIÓN DE EMPRESA ACTIVA
  // ===========================================================================

  setActiveCompany(companyId: number | null): void {
    this._activeCompanyId.set(companyId);
    if (companyId === null) {
      this.removeGlobal(this.ACTIVE_COMPANY_KEY);
    } else {
      this.setGlobal<number>(this.ACTIVE_COMPANY_KEY, companyId);
    }
  }

  private loadInitialCompanyId(): number | null {
    if (!this.isBrowser) return null;
    return this.getGlobal<number | null>(this.ACTIVE_COMPANY_KEY, null);
  }

  // ===========================================================================
  // API REACTIVA CON SIGNALS (Ideal para templates y computed en Zoneless)
  // ===========================================================================

  /**
   * Devuelve un Signal de solo lectura sincronizado con una clave global de la app.
   * Se actualiza automáticamente ante cambios locales o en otras pestañas.
   */
  globalSignal<T>(key: string, defaultValue: T): Signal<T> {
    const fullKey = this.buildGlobalKey(key);
    return this.getOrCreateRegistryEntry<T>(fullKey, defaultValue).sig.asReadonly();
  }

  /**
   * Devuelve un Signal de solo lectura vinculado a la empresa activa.
   * Reacciona automáticamente si cambia el valor almacenado O si el usuario cambia de empresa.
   */
  companySignal<T>(key: string, defaultValue: T): Signal<T> {
    return computed(() => {
      const companyId = this._activeCompanyId();
      if (companyId === null) {
        return defaultValue;
      }
      const fullKey = this.buildCompanyKey(companyId, key);
      return this.getOrCreateRegistryEntry<T>(fullKey, defaultValue).sig();
    });
  }

  // ===========================================================================
  // ALMACENAMIENTO GLOBAL (Nivel Aplicación - Compartido entre empresas)
  // ===========================================================================

  setGlobal<T>(key: string, value: T, ttlMs?: number): boolean {
    const fullKey = this.buildGlobalKey(key);
    return this.writeRaw<T>(fullKey, value, ttlMs);
  }

  getGlobal<T>(key: string): T | null;
  getGlobal<T>(key: string, defaultValue: T): T;
  getGlobal<T>(key: string, defaultValue: T | null = null): T | null {
    const fullKey = this.buildGlobalKey(key);
    return this.readRaw<T>(fullKey, defaultValue);
  }

  removeGlobal(key: string): void {
    if (!this.isBrowser) return;
    this.removeRaw(this.buildGlobalKey(key));
  }

  // ===========================================================================
  // ALMACENAMIENTO AISLADO POR EMPRESA (Multi-Tenant)
  // ===========================================================================

  setForCompany<T>(
    key: string,
    value: T,
    options?: { ttlMs?: number; companyId?: number }
  ): boolean {
    const targetCompanyId = options?.companyId ?? this._activeCompanyId();
    if (targetCompanyId === null || targetCompanyId === undefined) {
      console.warn(`[StorageService] No hay empresa activa para guardar la clave "${key}".`);
      return false;
    }
    const fullKey = this.buildCompanyKey(targetCompanyId, key);
    return this.writeRaw<T>(fullKey, value, options?.ttlMs);
  }

  getForCompany<T>(key: string, defaultValue?: null, companyId?: number): T | null;
  getForCompany<T>(key: string, defaultValue: T, companyId?: number): T;
  getForCompany<T>(
    key: string,
    defaultValue: T | null = null,
    companyId?: number
  ): T | null {
    const targetCompanyId = companyId ?? this._activeCompanyId();
    if (targetCompanyId === null || targetCompanyId === undefined) {
      return defaultValue;
    }
    const fullKey = this.buildCompanyKey(targetCompanyId, key);
    return this.readRaw<T>(fullKey, defaultValue);
  }

  removeForCompany(key: string, companyId?: number): void {
    if (!this.isBrowser) return;
    const targetCompanyId = companyId ?? this._activeCompanyId();
    if (targetCompanyId === null || targetCompanyId === undefined) return;
    this.removeRaw(this.buildCompanyKey(targetCompanyId, key));
  }

  // ===========================================================================
  // LIMPIEZA SEGURA PARA MULTI-APP EN cPANEL Y MULTI-EMPRESA
  // ===========================================================================

  clearCompanyData(companyId?: number): void {
    if (!this.isBrowser) return;
    const targetCompanyId = companyId ?? this._activeCompanyId();
    if (targetCompanyId === null || targetCompanyId === undefined) return;

    const companyPrefix = `${this.basePrefix}:company:${targetCompanyId}:`;
    this.removeKeysByPrefix(companyPrefix);
  }

  /**
   * Limpia todos los datos de esta aplicación (ej. al cerrar sesión),
   * sin afectar otras apps desplegadas bajo el mismo dominio en cPanel.
   */
  clearAllAppData(preserveGlobalKeys: string[] = []): void {
    if (!this.isBrowser) return;

    const preservedFullKeys = new Set(
      preserveGlobalKeys.map((k) => this.buildGlobalKey(k))
    );

    const appRootPrefix = `${this.config.appPrefix}:`;
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(appRootPrefix) && !preservedFullKeys.has(k)) {
        keysToRemove.push(k);
      }
    }

    keysToRemove.forEach((k) => this.removeRaw(k));
    this._activeCompanyId.set(null);
  }

  purgeExpired(): number {
    if (!this.isBrowser) return 0;

    const appRootPrefix = `${this.config.appPrefix}:`;
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(appRootPrefix)) continue;

      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw) as StorageEnvelope<unknown>;
        if (parsed.expiresAt && parsed.expiresAt <= now) {
          expiredKeys.push(key);
        }
      } catch {
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach((k) => this.removeRaw(k));
    return expiredKeys.length;
  }

  // ===========================================================================
  // MÉTODOS INTERNOS DE SERIALIZACIÓN, SIGNALS Y SINCRONIZACIÓN
  // ===========================================================================

  private get basePrefix(): string {
    return `${this.config.appPrefix}:${this.config.appVersion}`;
  }

  private buildGlobalKey(key: string): string {
    return `${this.basePrefix}:global:${key}`;
  }

  private buildCompanyKey(companyId: number, key: string): string {
    return `${this.basePrefix}:company:${companyId}:${key}`;
  }

  private getOrCreateRegistryEntry<T>(
    fullKey: string,
    defaultValue: T
  ): SignalRegistryEntry<T> {
    const existing = this.signalRegistry.get(fullKey);
    if (existing) {
      return existing as SignalRegistryEntry<T>;
    }

    const initialValue = this.readRaw<T>(fullKey, defaultValue) as T;
    const entry: SignalRegistryEntry<T> = {
      sig: signal<T>(initialValue),
      defaultValue,
    };

    this.signalRegistry.set(fullKey, entry as SignalRegistryEntry<unknown>);
    return entry;
  }

  private notifyRegistryWrite<T>(fullKey: string, value: T): void {
    const entry = this.signalRegistry.get(fullKey);
    if (entry) {
      entry.sig.set(value);
    }
  }

  private notifyRegistryReset(fullKey: string): void {
    const entry = this.signalRegistry.get(fullKey);
    if (entry) {
      entry.sig.set(entry.defaultValue);
    }
  }

  private writeRaw<T>(fullKey: string, value: T, ttlMs?: number): boolean {
    if (!this.isBrowser) return false;

    const now = Date.now();
    const envelope: StorageEnvelope<T> = {
      value,
      updatedAt: now,
      ...(ttlMs && ttlMs > 0 ? { expiresAt: now + ttlMs } : {}),
    };

    const serialized = JSON.stringify(envelope);

    try {
      localStorage.setItem(fullKey, serialized);
      this.notifyRegistryWrite(fullKey, value);
      return true;
    } catch (error) {
      if (this.isQuotaExceededError(error)) {
        this.purgeExpired();
        try {
          localStorage.setItem(fullKey, serialized);
          this.notifyRegistryWrite(fullKey, value);
          return true;
        } catch {
          console.error(`[StorageService] Cuota de LocalStorage excedida para "${fullKey}".`);
        }
      }
      return false;
    }
  }

  private readRaw<T>(fullKey: string, defaultValue: T | null): T | null {
    if (!this.isBrowser) return defaultValue;

    const raw = localStorage.getItem(fullKey);
    if (raw === null) return defaultValue;

    try {
      const envelope = JSON.parse(raw) as StorageEnvelope<T>;

      if (envelope.expiresAt && envelope.expiresAt <= Date.now()) {
        this.removeRaw(fullKey);
        return defaultValue;
      }

      return envelope.value !== undefined ? envelope.value : defaultValue;
    } catch {
      this.removeRaw(fullKey);
      return defaultValue;
    }
  }

  private removeRaw(fullKey: string): void {
    localStorage.removeItem(fullKey);
    this.notifyRegistryReset(fullKey);
  }

  private removeKeysByPrefix(prefix: string): void {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => this.removeRaw(k));
  }

  private isQuotaExceededError(error: unknown): boolean {
    return (
      error instanceof DOMException &&
      (error.name === 'QuotaExceededError' ||
        error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
    );
  }

  /**
   * Sincroniza empresa activa y cualquier Signal registrado cuando ocurren
   * cambios en otras pestañas del navegador (dispara detección de cambios en Zoneless).
   */
  private listenCrossTabChanges(): void {
    const activeCompanyFullKey = this.buildGlobalKey(this.ACTIVE_COMPANY_KEY);
    const appRootPrefix = `${this.config.appPrefix}:`;

    const handler = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || !event.key) return;
      if (!event.key.startsWith(appRootPrefix)) return;

      // 1. Sincronizar cambio de empresa activa o cierre de sesión
      if (event.key === activeCompanyFullKey) {
        if (event.newValue === null) {
          this._activeCompanyId.set(null);
        } else {
          try {
            const parsed = JSON.parse(event.newValue) as StorageEnvelope<number>;
            this._activeCompanyId.set(parsed.value ?? null);
          } catch {
            this._activeCompanyId.set(null);
          }
        }
      }

      // 2. Sincronizar cualquier Signal suscrito a esa clave en la pestaña actual
      if (event.newValue === null) {
        this.notifyRegistryReset(event.key);
      } else {
        try {
          const parsed = JSON.parse(event.newValue) as StorageEnvelope<unknown>;
          this.notifyRegistryWrite(event.key, parsed.value);
        } catch {
          this.notifyRegistryReset(event.key);
        }
      }
    };

    window.addEventListener('storage', handler);
    this.destroyRef.onDestroy(() => window.removeEventListener('storage', handler));
  }
}