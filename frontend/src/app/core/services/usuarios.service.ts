import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PaginatedResponse } from '../models/api.models';

export type UserRole = 'ADMIN' | 'OPERADOR' | 'LECTURA';

export interface Usuario {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  role_display: string;
  phone: string;
  is_active: boolean;
  is_admin: boolean;
  can_edit: boolean;
}

export interface UsuarioPayload {
  id: number;
  username: string;
  password: string;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  phone: string;
  is_active: boolean;
}


@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  private endpoint = `/core/usuarios`;

  getUsers(query: Record<string, string | number> = {}): Observable<PaginatedResponse<Usuario>> {
    let params = new HttpParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        params = params.set(k, String(v));
      }
    });
    return this.http.get<PaginatedResponse<Usuario>>(`${this.apiUrl}${this.endpoint}/`, { params });
  }

  getUserById(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}${this.endpoint}/${id}/`);
  }

  createUser(data: Partial<UsuarioPayload>): Observable<UsuarioPayload> {
    return this.http.post<UsuarioPayload>(`${this.apiUrl}${this.endpoint}/`, data);
  }

  updateUser(id: number, data: Partial<UsuarioPayload>): Observable<UsuarioPayload> {
    return this.http.patch<UsuarioPayload>(`${this.apiUrl}${this.endpoint}/${id}/`, data);
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}${this.endpoint}/${id}/`);
  }


}