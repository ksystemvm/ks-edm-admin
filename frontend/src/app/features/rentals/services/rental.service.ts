import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Rental } from '../models/rental.model';

@Injectable({ providedIn: 'root' })
export class RentalService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}rentals/contracts/`; // Asegúrate de que esta sea la ruta de tu API

  rentalsList = signal<Rental[]>([]);
  isLoading = signal<boolean>(false);

  getRentals(): Observable<any> {
    this.isLoading.set(true);
    return this.http.get<any>(this.apiUrl).pipe(
      tap(response => {
        const data = 'results' in response ? response.results : response;
        this.rentalsList.set(data);
        this.isLoading.set(false);
      })
    );
  }

  // Crear un nuevo contrato (POST)
  createRental(rentalData: any): Observable<Rental> {
    return this.http.post<Rental>(this.apiUrl, rentalData);
  }

  // Actualizar un contrato existente (PUT)
  updateRental(id: number, rentalData: any): Observable<Rental> {
    return this.http.put<Rental>(`${this.apiUrl}${id}/`, rentalData);
  }

  deleteRental(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}${id}/`).pipe(
      tap(() => this.getRentals().subscribe()) // Refresca la tabla automáticamente
    );
  }
}