import { Injectable, signal, computed, effect } from '@angular/core';
import { environment } from '../../../environments/environment';

export interface UserSession {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'SUPERVISOR' | 'SELLER' | 'USER';
  roleDisplay: string;
  company: {
    id: number;
    name: string;
  } | null;
}

export interface AppStorageSchema {
  authToken: string | null;
  refreshToken: string | null;
  currentUser: UserSession | null;
  activeCompanyId: number | null;
  selectedBuildingId: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private readonly STORAGE_KEY = environment.storageKey;

  // Signal primaria con el estado reactivo global
  private readonly state = signal<AppStorageSchema>(this.loadInitialStorage());

  // Signals computadas de alto rendimiento (auto-notifican a la vista en Zoneless)
  readonly authToken = computed(() => this.state().authToken);
  readonly refreshToken = computed(() => this.state().refreshToken);
  readonly currentUser = computed(() => this.state().currentUser);
  readonly activeCompanyId = computed(() => this.state().activeCompanyId);
  readonly selectedBuildingId = computed(() => this.state().selectedBuildingId);
  readonly isAuthenticated = computed(() => !!this.state().authToken);
  readonly userRole = computed(() => this.state().currentUser?.role ?? null);

  constructor() {
    // Sincronización automática con localStorage (efecto reactivo Zoneless)
    effect(() => {
      const currentState = this.state();
      try {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(currentState));
      } catch (error) {
        console.error('Error al persistir en localStorage:', error);
      }
    });
  }

  private loadInitialStorage(): AppStorageSchema {
    const defaultData: AppStorageSchema = {
      authToken: null,
      refreshToken: null,
      currentUser: null,
      activeCompanyId: null,
      selectedBuildingId: null
    };

    try {
      const rawData = localStorage.getItem(this.STORAGE_KEY);
      if (!rawData) return defaultData;
      return { ...defaultData, ...JSON.parse(rawData) };
    } catch {
      return defaultData;
    }
  }

  public setSession(access: string, refresh: string, user: UserSession): void {
    this.state.update(current => ({
      ...current,
      authToken: access,
      refreshToken: refresh,
      currentUser: user,
      activeCompanyId: user.company?.id ?? null
    }));
  }

  public setSelectedBuilding(buildingId: number | null): void {
    this.state.update(current => ({
      ...current,
      selectedBuildingId: buildingId
    }));
  }

  public clearSession(): void {
    this.state.update(current => ({
      ...current,
      authToken: null,
      refreshToken: null,
      currentUser: null,
      activeCompanyId: null,
      selectedBuildingId: null
    }));
  }

  public purgeStorage(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.state.set(this.loadInitialStorage());
  }
}