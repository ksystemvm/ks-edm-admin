import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Property } from '../models/property.model';

@Injectable({ providedIn: 'root' })
export class PropertyService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}register/properties/`;

  propertiesList = signal<Property[]>([]);
  isLoading = signal<boolean>(false);

  // Obtener propiedades (opcionalmente filtradas por piso o edificio)
  getProperties(params?: any): Observable<any> {
    this.isLoading.set(true);
    
    return this.http.get<any>(this.apiUrl, { params }).pipe(
      tap(response => {
        const data = 'results' in response ? response.results : response;
        this.propertiesList.set(data);
        this.isLoading.set(false);
      })
    );
  }

  createProperty(propertyData: any): Observable<Property> {
    return this.http.post<Property>(this.apiUrl, propertyData);
  }
}