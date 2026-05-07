import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { Currency } from '../models/currency.model';

@Injectable({ providedIn: 'root' })
export class CurrencyService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}register/currency/`;

  currenciesList = signal<Currency[]>([]);

  getCurrencies() {
    return this.http.get<Currency[]>(this.apiUrl).subscribe(data => this.currenciesList.set(data));
  }
}