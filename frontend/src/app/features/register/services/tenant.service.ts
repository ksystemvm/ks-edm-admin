import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Tenant } from '../models/tenant.model';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private http = inject(HttpClient);
  
  // Apuntamos a la ruta registrada en tu router de Django: router.register(r'tenant', ...)
  private apiUrl = `${environment.apiUrl}register/tenant/`;

  tenantsList = signal<Tenant[]>([]);
  isLoading = signal<boolean>(false);

  getTenants(): Observable<any> {
    this.isLoading.set(true);
    return this.http.get<any>(this.apiUrl).pipe(
      tap(response => {
        const data = 'results' in response ? response.results : response;
        this.tenantsList.set(data);
        this.isLoading.set(false);
      })
    );
  }

  deleteTenant(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}${id}/`).pipe(
      tap(() => this.getTenants().subscribe())
    );
  }

  getTenantById(id: number): Observable<Tenant> {
    return this.http.get<Tenant>(`${this.apiUrl}${id}/`);
  }

  createTenant(tenantData: any): Observable<Tenant> {
    return this.http.post<Tenant>(this.apiUrl, tenantData);
  }

  updateTenant(id: number, tenantData: any): Observable<Tenant> {
    return this.http.put<Tenant>(`${this.apiUrl}${id}/`, tenantData);
  }
}