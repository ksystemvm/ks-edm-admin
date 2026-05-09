import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

// Definimos la estructura exacta de nuestro Storage para TypeScript
export interface AppStorage {
  access_token: string;
  refresh_token: string;
  user?: any; // Aquí guardaremos los datos de 'accounts/me/'
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;
  
  // Nuestra llave única para esta app
  private readonly STORAGE_KEY = 'EDM_ADMIN_STORAGE';

  // El Signal mantiene el estado reactivo del usuario
  currentUser = signal<any | null>(null);

  constructor() {
    // Al recargar la página, recuperamos el usuario del storage agrupado
    this.loadUserFromStorage();
  }

  // --- MÉTODOS DE MANEJO DE STORAGE AGRUPADO ---

  private getStorage(): AppStorage | null {
    const data = localStorage.getItem(this.STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  }

  private setStorage(data: AppStorage): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
  }

  private loadUserFromStorage(): void {
    const storage = this.getStorage();
    if (storage && storage.user) {
      this.currentUser.set(storage.user);
    }
  }

  public getToken(): string | null {
    return this.getStorage()?.access_token || null;
  }

  // --- LÓGICA DE LOGIN ENCADENADA ---

  login(credentials: any): Observable<any> {
    // 1. Hacemos el POST para obtener los tokens
    return this.http.post<any>(`${this.apiUrl}token/`, credentials).pipe(
      tap(response => {
        // 2. Guardamos INMEDIATAMENTE los tokens en el storage agrupado.
        // Esto es vital para que el Interceptor pueda inyectarlo en la siguiente petición.
        this.setStorage({
          access_token: response.access || response.token, // Ajusta según el nombre exacto que devuelva tu Django
          refresh_token: response.refresh || ''
        });
      }),
      // 3. switchMap "cambia" la petición original por una nueva. 
      // Ahora pedimos los datos completos del usuario.
      switchMap(() => {
        return this.http.get<any>(`${this.apiUrl}accounts/me/`);
      }),
      tap(userData => {
        // 4. Recuperamos el storage actual, le agregamos el usuario y guardamos de nuevo
        const currentStorage = this.getStorage();
        if (currentStorage) {
          currentStorage.user = userData;
          this.setStorage(currentStorage);
        }
        // 5. Actualizamos el Signal para que el Dashboard reaccione y muestre los botones correctos
        this.currentUser.set(userData);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    this.currentUser.set(null);
  }
}