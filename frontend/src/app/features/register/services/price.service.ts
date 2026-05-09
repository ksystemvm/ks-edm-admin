import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PriceService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}prices/`;

  // Crear un nuevo precio asignado a una propiedad
  createPrice(priceData: any): Observable<any> {
    return this.http.post(this.apiUrl, priceData);
  }

  // Eliminar un precio específico
  deletePrice(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}${id}/`);
  }
}