import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Invoice, Payment, CreatePaymentPayload, InvoiceStatus } from '../models/billing.model';

@Injectable({
  providedIn: 'root'
})
export class BillingService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/invoices`;
  private readonly paymentsUrl = `${environment.apiUrl}/payments`;

  // Signals para el estado reactivo global del módulo
  readonly invoices = signal<Invoice[]>([]);
  readonly isLoading = signal<boolean>(false);

  /**
   * Obtiene el listado de facturas aplicando filtros opcionales
   */
  getInvoices(statusFilter?: InvoiceStatus | '', searchTerm: string = ''): Observable<{ results: Invoice[] } | Invoice[]> {
    this.isLoading.set(true);
    let params = new HttpParams();

    if (statusFilter) {
      params = params.set('status', statusFilter);
    }
    if (searchTerm) {
      params = params.set('search', searchTerm);
    }

    return this.http.get<any>(this.apiUrl, { params }).pipe(
      tap((response) => {
        const list = Array.isArray(response) ? response : response.results ?? [];
        this.invoices.set(list);
        this.isLoading.set(false);
      })
    );
  }

  /**
   * Descarga o visualiza el archivo PDF de la factura
   */
  downloadInvoicePdf(invoiceId: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${invoiceId}/download-pdf/`, {
      responseType: 'blob'
    });
  }

  /**
   * Registra un nuevo abono/pago enviando datos en multipart/form-data
   */
  registerPayment(payload: CreatePaymentPayload): Observable<Payment> {
    const formData = new FormData();
    formData.append('invoice', payload.invoice.toString());
    formData.append('payment_method', payload.paymentMethod);
    formData.append('amount_paid', payload.amountPaid.toString());
    formData.append('currency', payload.currency.toString());
    formData.append('reference_number', payload.referenceNumber);
    formData.append('payment_date', payload.paymentDate);

    if (payload.receiptVoucher) {
      formData.append('receipt_voucher', payload.receiptVoucher);
    }

    return this.http.post<Payment>(this.paymentsUrl, formData);
  }

  /**
   * Verifica un pago registrado por el arrendatario
   */
  verifyPayment(paymentId: number): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.paymentsUrl}/${paymentId}/verify-payment/`, {});
  }
}