import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Floor } from '../models/floor.model';

@Injectable({ providedIn: 'root' })
export class FloorService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}register/floors/`;

  floorsList = signal<Floor[]>([]);
  isLoading = signal<boolean>(false);

  // Obtener pisos (opcionalmente filtrados por edificio)
  getFloors(buildingId?: number): Observable<any> {
    this.isLoading.set(true);
    // Si pasamos un buildingId, usamos el filtro de Django: ?building=X
    const url = buildingId ? `${this.apiUrl}?building=${buildingId}` : this.apiUrl;
    
    return this.http.get<any>(url).pipe(
      tap(response => {
        const data = 'results' in response ? response.results : response;
        this.floorsList.set(data);
        this.isLoading.set(false);
      })
    );
  }

  createFloor(floorData: any): Observable<Floor> {
    return this.http.post<Floor>(this.apiUrl, floorData);
  }

}