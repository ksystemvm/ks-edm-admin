import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Building, PaginatedResponse } from '../models/building.model';

@Injectable({
  providedIn: 'root'
})
export class BuildingService {
  private http = inject(HttpClient); 
  private apiUrl = `${environment.apiUrl}register/buildings/`;

  buildingsList = signal<Building[]>([]);
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  getBuildings(): Observable<any> {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    return this.http.get<Building[] | PaginatedResponse<Building>>(this.apiUrl).pipe(
      tap(response => {
        // Validamos si Django envía la respuesta paginada (.results) o un array plano
        const data = 'results' in response ? response.results : response;
        
        this.buildingsList.set(data); // Guardamos los datos en el Signal
        this.isLoading.set(false);
      }),
      catchError(error => {
        this.isLoading.set(false);
        this.errorMessage.set('Error al cargar la lista de edificios.');
        console.error('Error fetching buildings:', error);
        return throwError(() => error);
      })
    );
  }

  getBuildingById(id: number): Observable<Building> {
    return this.http.get<Building>(`${this.apiUrl}${id}/`);
  }

  createBuilding(buildingData: any): Observable<Building> {
    return this.http.post<Building>(this.apiUrl, buildingData).pipe(
      tap(() => {
        // Si se crea exitosamente, volvemos a descargar la lista actualizada
        this.getBuildings().subscribe(); 
      })
    );
  }

  updateBuilding(id: number, buildingData: any): Observable<Building> {
    return this.http.put<Building>(`${this.apiUrl}${id}/`, buildingData).pipe(
      tap(() => this.getBuildings().subscribe())
    )
  }  
        
  deleteBuilding(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}${id}/`).pipe(
      tap(() => this.getBuildings().subscribe())
    );
  }

  
}