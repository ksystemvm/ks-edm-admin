import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CsvImportResult, PaginatedResponse } from '../models/api.models';

export const MaestrosEndpoints = {
  Edificio: 'inmuebles/edificios',
}

@Injectable({ providedIn: 'root' })
export class MaestrosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  listar<T>(endpoint: string, query: Record<string, string | number> = {}): Observable<PaginatedResponse<T>> {
    let params = new HttpParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        params = params.set(k, String(v));
      }
    });
    return this.http.get<PaginatedResponse<T>>(`${this.apiUrl}/${endpoint}/`, { params });
  }

  crear<T>(endpoint: string, data: Partial<T>): Observable<T> {
    return this.http.post<T>(`${this.apiUrl}/${endpoint}/`, data);
  }

  actualizar<T>(endpoint: string, id: number, data: Partial<T>): Observable<T> {
    return this.http.patch<T>(`${this.apiUrl}/${endpoint}/${id}/`, data);
  }

  sincronizarTasasAutomaticas(): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(
      `${this.apiUrl}/core/tasas-cambio/sincronizar-automaticas/`,
      {}
    );
  }

  descargarPlantillaCsv(endpoint: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${endpoint}/plantilla-csv/`, {
      responseType: 'blob',
    });
  }

  importarCsv(endpoint: string, file: File, dryRun: boolean): Observable<CsvImportResult> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('dry_run', String(dryRun));
    return this.http.post<CsvImportResult>(`${this.apiUrl}/${endpoint}/importar-csv/`, formData);
  }

  eliminar(endpoint: string, id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${endpoint}/${id}/`);
  }
}