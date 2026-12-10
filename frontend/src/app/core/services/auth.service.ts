import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, switchMap, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Usuario } from '../models/api.models';

interface TokenResponse {
  access: string;
  refresh: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  private readonly ACCESS_KEY = 'ks_access_token';
  private readonly REFRESH_KEY = 'ks_refresh_token';
  private readonly USER_KEY = 'ks_current_user';

  readonly currentUser = signal<Usuario | null>(this.loadStoredUser());
  readonly isAuthenticated = computed(() => !!this.currentUser() && !!this.getAccessToken());
  readonly isAdmin = computed(() => this.currentUser()?.es_admin ?? false);
  readonly puedeEditar = computed(() => this.currentUser()?.puede_editar ?? false);

  login(username: string, password: string): Observable<Usuario> {
    return this.http.post<TokenResponse>(`${this.apiUrl}/auth/token/`, { username, password }).pipe(
      tap((tokens) => {
        localStorage.setItem(this.ACCESS_KEY, tokens.access);
        localStorage.setItem(this.REFRESH_KEY, tokens.refresh);
      }),
      switchMap(() => this.cargarPerfil())
    );
  }

  cargarPerfil(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/core/me/`).pipe(
      tap((user) => {
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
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
          localStorage.setItem(this.ACCESS_KEY, res.access);
          if (res.refresh) {
            localStorage.setItem(this.REFRESH_KEY, res.refresh);
          }
        })
      );
  }

  logout(): void {
    localStorage.removeItem(this.ACCESS_KEY);
    localStorage.removeItem(this.REFRESH_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getAccessToken(): string | null {
    return localStorage.getItem(this.ACCESS_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(this.REFRESH_KEY);
  }

  private loadStoredUser(): Usuario | null {
    const raw = localStorage.getItem(this.USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Usuario;
    } catch {
      return null;
    }
  }
}