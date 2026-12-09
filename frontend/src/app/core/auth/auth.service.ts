import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService } from '../storage/storage.service';
import {
  ApiResponse,
  AuthUser,
  LoginPayload,
  SKIP_AUTH,
  TokenPair,
  UserCompanyMembership,
  UserRole,
} from './auth.models';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);

  private readonly ACCESS_TOKEN_KEY = 'access_token';
  private readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private readonly USER_KEY = 'current_user';
  private readonly COMPANIES_KEY = 'user_companies';

  private readonly appVersion = signal<string>(environment.appVersion ?? 'v1');

  /** Estado reactivo sincronizado con StorageService */
  readonly currentUser = this.storage.globalSignal<AuthUser | null>(this.USER_KEY, null);
  readonly companies = this.storage.globalSignal<UserCompanyMembership[]>(
    this.COMPANIES_KEY,
    []
  );
  readonly activeCompanyId = this.storage.activeCompanyId;

  readonly isAuthenticated = computed(
    () => Boolean(this.getAccessToken()) && this.currentUser() !== null
  );

  readonly activeCompany = computed<UserCompanyMembership | null>(() => {
    const id = this.activeCompanyId();
    if (id === null) return null;
    return this.companies().find((c) => c.id === id) ?? null;
  });

  readonly currentRole = computed<UserRole | null>(() => {
    const user = this.currentUser();
    if (!user) return null;
    if (user.is_superuser) return 'ADMIN';
    return this.activeCompany()?.current_role ?? user.role ?? null;
  });

  /** Indica si una petición de renovación de token está en curso */
  private readonly _isRefreshing = signal(false);
  readonly isRefreshing = this._isRefreshing.asReadonly();

  // ===========================================================================
  // AUTENTICACIÓN Y SESIÓN
  // ===========================================================================

  login(credentials: LoginPayload): Observable<AuthUser> {
    const context = new HttpContext().set(SKIP_AUTH, true);

    return this.http
      .post<TokenPair | ApiResponse<TokenPair>>(
        `${environment.apiUrl}/${this.appVersion()}/auth/login/`,
        credentials,
        { context }
      )
      .pipe(
        map((res) => this.unwrap<TokenPair>(res)),
        tap((tokens) => this.persistTokens(tokens)),
        switchMap(() => this.loadUserContext())
      );
  }

  /**
   * Carga el perfil del usuario autenticado y sus empresas disponibles.
   * Si solo pertenece a una empresa, la selecciona automáticamente.
   */
  loadUserContext(): Observable<AuthUser> {
    return this.http
      .get<AuthUser | ApiResponse<AuthUser>>(`${environment.apiUrl}/${this.appVersion()}/auth/users/me/`)
      .pipe(
        map((res) => this.unwrap<AuthUser>(res)),
        tap((user) => this.storage.setGlobal(this.USER_KEY, user)),
        switchMap((user) =>
          this.fetchUserCompanies().pipe(
            map(() => user),
            catchError(() => of(user))
          )
        )
      );
  }

  fetchUserCompanies(): Observable<UserCompanyMembership[]> {
    return this.http
      .get<UserCompanyMembership[] | ApiResponse<UserCompanyMembership[]>>(
        `${environment.apiUrl}/${this.appVersion()}/companies/company/`
      )
      .pipe(
        map((res) => {
          console.log(res);
          const data = this.unwrap<
            UserCompanyMembership[] | { results: UserCompanyMembership[] }
          >(res);
          console.log(data);
          return Array.isArray(data) ? data : (data.results ?? []);
        }),
        tap((companyList) => {
          this.storage.setGlobal(this.COMPANIES_KEY, companyList);

          const currentId = this.activeCompanyId();
          const stillValid = companyList.some((c) => c.id === currentId);

          if (!stillValid) {
            if (companyList.length === 1) {
              this.storage.setActiveCompany(companyList[0].id);
            } else {
              this.storage.setActiveCompany(null);
            }
          }
        })
      );
  }

  /**
   * Renueva el access_token usando el refresh_token almacenado.
   * Soporta rotación de refresh tokens configurada en SimpleJWT.
   */
  refreshAccessToken(): Observable<string> {
    const refresh = this.getRefreshToken();
    if (!refresh) {
      return throwError(() => new Error('No hay refresh_token disponible.'));
    }

    this._isRefreshing.set(true);
    const context = new HttpContext().set(SKIP_AUTH, true);

    return this.http
      .post<TokenPair | ApiResponse<TokenPair>>(
        `${environment.apiUrl}/${this.appVersion()}/auth/token/refresh/`,
        { refresh },
        { context }
      )
      .pipe(
        map((res) => this.unwrap<TokenPair>(res)),
        tap((tokens) => {
          this.persistTokens(tokens);
          this._isRefreshing.set(false);
        }),
        map((tokens) => tokens.access),
        catchError((err) => {
          this._isRefreshing.set(false);
          return throwError(() => err);
        })
      );
  }

  selectCompany(companyId: number): void {
    this.storage.setActiveCompany(companyId);
  }

  /**
   * Cierra sesión limpiando únicamente los datos de esta app en cPanel,
   * preservando las preferencias visuales (ui_theme).
   */
  logout(redirectToLogin = true): void {
    this.storage.clearAllAppData(['ui_theme']);
    if (redirectToLogin) {
      this.router.navigate(['/auth/login']);
    }
  }

  // ===========================================================================
  // HELPERS DE TOKENS Y DESEMPAQUETADO
  // ===========================================================================

  getAccessToken(): string | null {
    return this.storage.getGlobal<string>(this.ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return this.storage.getGlobal<string>(this.REFRESH_TOKEN_KEY);
  }

  private persistTokens(tokens: TokenPair): void {
    if (tokens.access) {
      // TTL alineado con ACCESS_TOKEN_LIFETIME (60 min) con margen de seguridad
      this.storage.setGlobal(this.ACCESS_TOKEN_KEY, tokens.access, 60 * 60 * 1000);
    }
    if (tokens.refresh) {
      // TTL alineado con REFRESH_TOKEN_LIFETIME (7 días)
      this.storage.setGlobal(
        this.REFRESH_TOKEN_KEY,
        tokens.refresh,
        7 * 24 * 60 * 60 * 1000
      );
    }
  }

  private unwrap<T>(response: T | ApiResponse<T>): T {
    if (
      response !== null &&
      typeof response === 'object' &&
      'data' in response &&
      response.data !== undefined
    ) {
      return (response as ApiResponse<T>).data;
    }
    return response as T;
  }
}