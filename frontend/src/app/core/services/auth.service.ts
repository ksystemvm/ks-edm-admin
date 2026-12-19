import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, switchMap, tap } from 'rxjs';
import { StorageService } from './storage.service';
import { environment } from '../../../environments/environment';
import { Usuario } from './usuarios.service';

interface TokenResponse {
  access: string;
  refresh: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);
  private readonly apiUrl = environment.apiUrl;

  private readonly ACCESS_KEY = 'ACCESS_TOKEN';
  private readonly REFRESH_KEY = 'REFRESH_TOKEN';
  private readonly USER_KEY = 'CURRENT_USER';

  readonly currentUser = signal<Usuario | null>(this.loadStoredUser());
  readonly isAuthenticated = computed(() => !!this.currentUser() && !!this.getAccessToken());
  readonly isAdmin = computed(() => this.currentUser()?.is_admin ?? false);
  readonly puedeEditar = computed(() => this.currentUser()?.can_edit ?? false);

  login(username: string, password: string): Observable<Usuario> {
    return this.http.post<TokenResponse>(`${this.apiUrl}/auth/token/`, { username, password }).pipe(
      tap((tokens) => {
        this.storage.setItem(this.ACCESS_KEY, tokens.access);
        this.storage.setItem(this.REFRESH_KEY, tokens.refresh);
      }),
      switchMap(() => this.cargarPerfil())
    );
  }

  cargarPerfil(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/core/me/`).pipe(
      tap((user) => {
        this.storage.setItem(this.USER_KEY, JSON.stringify(user));
        this.currentUser.set(user);
      })
    );
  }

  refreshToken(): Observable<{ access: string; refresh?: string }> {
    const refresh = this.getRefreshToken();
    return this.http
      .post<{ access: string; refresh?: string }>(`${this.apiUrl}/auth/token/refresh/`, { refresh })
      .pipe(
        tap((res) => {
          this.storage.setItem(this.ACCESS_KEY, res.access);
          if (res.refresh) {
            this.storage.setItem(this.REFRESH_KEY, res.refresh);
          }
        })
      );
  }

  logout(): void {
    this.storage.removeItem(this.ACCESS_KEY);
    this.storage.removeItem(this.REFRESH_KEY);
    this.storage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
    this.storage.clearAppStorage();
    this.router.navigate(['/login']);
  }

  getAccessToken(): string | null {
    return this.storage.getItem(this.ACCESS_KEY);
  }

  getRefreshToken(): string | null {
    return this.storage.getItem(this.REFRESH_KEY);
  }

  private loadStoredUser(): Usuario | null {
    const raw = this.storage.getItem(this.USER_KEY) as string || '';
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Usuario;
    } catch {
      return null;
    }
  }

  public getUserRole() {
    return {
      role: this.currentUser()?.role || 'LECTURA',
      role_display: this.currentUser()?.role_display || 'Usuario'
    }
  }


}