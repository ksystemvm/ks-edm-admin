import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly prefix = environment.appPrefix;

  private generateKey(key: string): string {
    return `${this.prefix}_${key}`;
  }

  setItem(key: string, value: unknown): void {
    try {
      const serializedValue = JSON.stringify(value);
      localStorage.setItem(this.generateKey(key), serializedValue);
    } catch (error) {
      console.error('Error guardando en localStorage', error);
    }
  }

  getItem<T>(key: string): T | null {
    try {
      const item = localStorage.getItem(this.generateKey(key));
      return item ? (JSON.parse(item) as T) : null;
    } catch (error) {
      console.error('Error leyendo de localStorage', error);
      return null;
    }
  }

  removeItem(key: string): void {
    localStorage.removeItem(this.generateKey(key));
  }

  /**
   * Elimina ÚNICAMENTE las claves de esta aplicación específica,
   * respetando los datos de otras apps en el mismo dominio.
   */
  clearAppStorage(): void {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.prefix)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  }
}