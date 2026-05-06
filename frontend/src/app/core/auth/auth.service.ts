// frontend\src\app\core\auth\auth.service.ts

import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthResponse, UserPayload } from './auth_models';
import { tap } from 'rxjs/operators';
import { jwtDecode } from 'jwt-decode';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;
  private loginUrl = `${this.apiUrl}token/`;

  currentUser = signal<UserPayload | null>(null);

  constructor() {
    // Al iniciar la app, verificamos si existe una sesión iniciada.
    this.checkInitialAuth();
  }

  /** 
   * Petición POST a Django para obtener tokens e Iniciar Sesión
   */
  login(credentials: any) {
    return this.http
      .post<AuthResponse>(`${this.loginUrl}`, credentials)
      .pipe(
        tap((response: AuthResponse) => this.setSession(response))
      );
  }

  /**
   * Cierra sesión limpiando el almacenamiento y el estado del usuario.
   */
  logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    this.currentUser.set(null);
  }

  /**
   * @returns Devuelve el token de acceso actual
   */
  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  /**
   * Almacena los tokens, inicia la sesión y actualiza al usuario actual
   */
  private setSession(authResult: AuthResponse) {
    localStorage.setItem('access_token', authResult.access);
    if (authResult.refresh) {
      localStorage.setItem('refresh_token', authResult.refresh);
    }
    this.decodeAndSetUser(authResult.access);
  }

  /**
   * Carga el token de localStorage al recargar la página del sistema
   */
  private checkInitialAuth() {
    const token = this.getToken();
    if (token) {
      this.decodeAndSetUser(token);
    }
  }

  /**
   * Extrae los datos codificados en el token para registrar al Usuario actual.
   */
  private decodeAndSetUser(token: string) {
    try {
      const decodedPayload = jwtDecode<UserPayload>(token);
      
      // Verificamos si el token ya expiró
      const currentTime = Math.floor(Date.now() / 1000);
      if (decodedPayload.exp && decodedPayload.exp < currentTime) {
        this.logout(); // Token expirado
        return;
      }

      this.currentUser.set(decodedPayload);
    } catch (error) {
      console.error('Error al decodificar el token:', error);
      this.logout();
    }
  }

}
