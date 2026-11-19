import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { ApiResponse } from '../../core/auth/auth.models';
import { StorageService } from '../../core/storage/storage.service';
import {
  CompanyMemberItem,
  CompanyProfile,
  CompanySettings,
  Currency,
  ExchangeRate,
  PaginatedResult,
  PaymentMethod,
  Tax,
} from './settings.models';

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly storage = inject(StorageService);

  private readonly COMPANIES_API = `${environment.apiUrl}/companies`;
  private readonly BILLING_API = `${environment.apiUrl}/billing`;

  /** Estado reactivo compartido dentro del módulo */
  readonly settings = signal<CompanySettings | null>(null);
  readonly currencies = signal<Currency[]>([]);
  readonly exchangeRates = signal<ExchangeRate[]>([]);
  readonly taxes = signal<Tax[]>([]);
  readonly paymentMethods = signal<PaymentMethod[]>([]);
  readonly members = signal<CompanyMemberItem[]>([]);

  // ===========================================================================
  // 1. DATOS DE EMPRESA Y PARÁMETROS GENERALES (CompanySettings)
  // ===========================================================================

  getCompanyProfile(companyId: number): Observable<CompanyProfile> {
    return this.http
      .get<CompanyProfile | ApiResponse<CompanyProfile>>(
        `${this.COMPANIES_API}/${companyId}/`
      )
      .pipe(map((res) => this.unwrap<CompanyProfile>(res)));
  }

  updateCompanyProfile(
    companyId: number,
    payload: Partial<CompanyProfile>
  ): Observable<CompanyProfile> {
    return this.http
      .patch<CompanyProfile | ApiResponse<CompanyProfile>>(
        `${this.COMPANIES_API}/${companyId}/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<CompanyProfile>(res)),
        tap(() => {
          // Refresca el nombre/RIF de la empresa en el Topbar y StorageService
          this.authService.fetchUserCompanies().subscribe();
        })
      );
  }

  loadCurrentSettings(): Observable<CompanySettings> {
    const cached = this.storage.getForCompany<CompanySettings>('company_settings');
    if (cached && !this.settings()) {
      this.settings.set(cached);
    }

    return this.http
      .get<CompanySettings | ApiResponse<CompanySettings>>(
        `${this.COMPANIES_API}/settings/current/`
      )
      .pipe(
        map((res) => this.unwrap<CompanySettings>(res)),
        tap((data) => {
          this.settings.set(data);
          this.storage.setForCompany('company_settings', data, {
            ttlMs: 30 * 60 * 1000,
          });
        })
      );
  }

  updateCurrentSettings(
    payload: Partial<CompanySettings>
  ): Observable<CompanySettings> {
    return this.http
      .patch<CompanySettings | ApiResponse<CompanySettings>>(
        `${this.COMPANIES_API}/settings/current/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<CompanySettings>(res)),
        tap((updated) => {
          this.settings.set(updated);
          this.storage.setForCompany('company_settings', updated, {
            ttlMs: 30 * 60 * 1000,
          });
        })
      );
  }

  // ===========================================================================
  // 2. MONEDAS Y TASAS DE CAMBIO
  // ===========================================================================

  loadCurrencies(): Observable<Currency[]> {
    return this.http
      .get<Currency[] | PaginatedResult<Currency> | ApiResponse<Currency[]>>(
        `${this.COMPANIES_API}/currencies/`,
        { params: { page_size: '100' } }
      )
      .pipe(
        map((res) => this.unwrapList<Currency>(res)),
        tap((list) => {
          this.currencies.set(list);
          this.storage.setForCompany('company_currencies', list, {
            ttlMs: 30 * 60 * 1000,
          });
        })
      );
  }

  createCurrency(payload: Partial<Currency>): Observable<Currency> {
    return this.http
      .post<Currency | ApiResponse<Currency>>(
        `${this.COMPANIES_API}/currencies/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<Currency>(res)),
        tap((created) => this.currencies.update((list) => [...list, created]))
      );
  }

  updateCurrency(id: number, payload: Partial<Currency>): Observable<Currency> {
    return this.http
      .patch<Currency | ApiResponse<Currency>>(
        `${this.COMPANIES_API}/currencies/${id}/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<Currency>(res)),
        tap((updated) =>
          this.currencies.update((list) =>
            list.map((c) => (c.id === id ? updated : c))
          )
        )
      );
  }

  loadExchangeRates(): Observable<ExchangeRate[]> {
    return this.http
      .get<
        ExchangeRate[] | PaginatedResult<ExchangeRate> | ApiResponse<ExchangeRate[]>
      >(`${this.COMPANIES_API}/exchange-rates/`, { params: { page_size: '50' } })
      .pipe(
        map((res) => this.unwrapList<ExchangeRate>(res)),
        tap((list) => this.exchangeRates.set(list))
      );
  }

  createExchangeRate(payload: Partial<ExchangeRate>): Observable<ExchangeRate> {
    return this.http
      .post<ExchangeRate | ApiResponse<ExchangeRate>>(
        `${this.COMPANIES_API}/exchange-rates/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<ExchangeRate>(res)),
        tap((created) =>
          this.exchangeRates.update((list) => [created, ...list])
        )
      );
  }

  // ===========================================================================
  // 3. IMPUESTOS Y MÉTODOS DE PAGO (apps.billing)
  // ===========================================================================

  loadTaxes(): Observable<Tax[]> {
    return this.http
      .get<Tax[] | PaginatedResult<Tax> | ApiResponse<Tax[]>>(
        `${this.BILLING_API}/taxes/`,
        { params: { page_size: '100' } }
      )
      .pipe(
        map((res) => this.unwrapList<Tax>(res)),
        tap((list) => this.taxes.set(list))
      );
  }

  createTax(payload: Partial<Tax>): Observable<Tax> {
    return this.http
      .post<Tax | ApiResponse<Tax>>(`${this.BILLING_API}/taxes/`, payload)
      .pipe(
        map((res) => this.unwrap<Tax>(res)),
        tap((created) => this.taxes.update((list) => [...list, created]))
      );
  }

  updateTax(id: number, payload: Partial<Tax>): Observable<Tax> {
    return this.http
      .patch<Tax | ApiResponse<Tax>>(
        `${this.BILLING_API}/taxes/${id}/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<Tax>(res)),
        tap((updated) =>
          this.taxes.update((list) =>
            list.map((t) => (t.id === id ? updated : t))
          )
        )
      );
  }

  loadPaymentMethods(): Observable<PaymentMethod[]> {
    return this.http
      .get<
        PaymentMethod[] | PaginatedResult<PaymentMethod> | ApiResponse<PaymentMethod[]>
      >(`${this.BILLING_API}/payment-methods/`, { params: { page_size: '100' } })
      .pipe(
        map((res) => this.unwrapList<PaymentMethod>(res)),
        tap((list) => this.paymentMethods.set(list))
      );
  }

  createPaymentMethod(payload: Partial<PaymentMethod>): Observable<PaymentMethod> {
    return this.http
      .post<PaymentMethod | ApiResponse<PaymentMethod>>(
        `${this.BILLING_API}/payment-methods/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<PaymentMethod>(res)),
        tap((created) =>
          this.paymentMethods.update((list) => [...list, created])
        )
      );
  }

  updatePaymentMethod(
    id: number,
    payload: Partial<PaymentMethod>
  ): Observable<PaymentMethod> {
    return this.http
      .patch<PaymentMethod | ApiResponse<PaymentMethod>>(
        `${this.BILLING_API}/payment-methods/${id}/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<PaymentMethod>(res)),
        tap((updated) =>
          this.paymentMethods.update((list) =>
            list.map((pm) => (pm.id === id ? updated : pm))
          )
        )
      );
  }

  // ===========================================================================
  // 4. MIEMBROS Y ROLES DE LA EMPRESA
  // ===========================================================================

  loadCompanyMembers(companyId: number): Observable<CompanyMemberItem[]> {
    return this.http
      .get<CompanyMemberItem[] | ApiResponse<CompanyMemberItem[]>>(
        `${this.COMPANIES_API}/${companyId}/members/`
      )
      .pipe(
        map((res) => this.unwrapList<CompanyMemberItem>(res)),
        tap((list) => this.members.set(list))
      );
  }

  addCompanyMember(
    companyId: number,
    payload: { user_id: number; role: string }
  ): Observable<CompanyMemberItem> {
    return this.http
      .post<CompanyMemberItem | ApiResponse<CompanyMemberItem>>(
        `${this.COMPANIES_API}/${companyId}/members/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<CompanyMemberItem>(res)),
        tap((created) => this.members.update((list) => [...list, created]))
      );
  }

  updateCompanyMember(
    companyId: number,
    memberId: number,
    payload: { role?: string; is_active?: boolean }
  ): Observable<CompanyMemberItem> {
    return this.http
      .patch<CompanyMemberItem | ApiResponse<CompanyMemberItem>>(
        `${this.COMPANIES_API}/${companyId}/members/${memberId}/`,
        payload
      )
      .pipe(
        map((res) => this.unwrap<CompanyMemberItem>(res)),
        tap((updated) =>
          this.members.update((list) =>
            list.map((m) => (m.id === memberId ? updated : m))
          )
        )
      );
  }

  // ===========================================================================
  // HELPERS DE DESEMPAQUETADO (CustomJSONRenderer + Paginación DRF)
  // ===========================================================================

  private unwrap<T>(response: T | ApiResponse<T>): T {
    if (
      response !== null &&
      typeof response === 'object' &&
      'data' in response &&
      response.data !== undefined
    ) {
      return (response as ApiResponse<T>).data;
    }
    return response as T;
  }

  private unwrapList<T>(
    response: T[] | PaginatedResult<T> | ApiResponse<T[] | PaginatedResult<T>>
  ): T[] {
    const unwrapped = this.unwrap<T[] | PaginatedResult<T>>(response);
    if (Array.isArray(unwrapped)) {
      return unwrapped;
    }
    if (
      unwrapped &&
      typeof unwrapped === 'object' &&
      'results' in unwrapped &&
      Array.isArray(unwrapped.results)
    ) {
      return unwrapped.results;
    }
    return [];
  }
}