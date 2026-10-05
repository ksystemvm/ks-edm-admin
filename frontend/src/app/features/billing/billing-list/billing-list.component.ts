import { Component, OnInit, inject, signal, ChangeDetectionStrategy, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormControl, FormGroup } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { BillingService } from '../../../core/services/billing.service';
import { Invoice, InvoiceStatus, CreatePaymentPayload } from '../../../core/models/billing.model';
import { PaymentModalComponent } from '../payment/payment-modal/payment-modal.component';

@Component({
  selector: 'app-billing-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PaymentModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      
      <!-- Titular del Módulo -->
      <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Módulo de Facturación y Cuentas por Cobrar</h1>
          <p class="text-xs text-slate-500 mt-1">Gestión integral de recibos, pagos de arrendamiento y saldos de inmuebles.</p>
        </div>
        <div class="flex gap-2">
          <button 
            (click)="loadInvoices()"
            class="px-4 py-2 text-xs font-semibold text-slate-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition flex items-center gap-2">
            🔄 Actualizar
          </button>
        </div>
      </div>

      <!-- Formulario Reactivo de Filtros y Búsqueda -->
      <div [formGroup]="filterForm" class="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row gap-4 justify-between items-center">
        
        <!-- Input de Búsqueda -->
        <div class="relative w-full sm:w-80">
          <input
            type="text"
            formControlName="search"
            placeholder="Buscar por Nº Factura, cliente o contrato..."
            class="w-full pl-9 pr-4 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"
          />
          <span class="absolute left-3 top-2.5 text-gray-400 text-xs">🔍</span>
        </div>

        <!-- Filtro por Estado -->
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <span class="text-xs font-semibold text-gray-500 whitespace-nowrap">Estado:</span>
          <select
            formControlName="status"
            class="w-full sm:w-48 border border-gray-300 rounded-xl px-3 py-2 text-xs text-gray-700 font-medium focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition">
            <option value="">Todos los Estados</option>
            <option value="PENDING">Pendientes por Pagar</option>
            <option value="PARTIALLY_PAID">Pagados Parcialmente</option>
            <option value="PAID">Pagados Totalmente</option>
            <option value="OVERDUE">Vencidos</option>
          </select>
        </div>

      </div>

      <!-- Tabla de Facturas -->
      <div class="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        
        @if (billingService.isLoading()) {
          <div class="py-12 text-center text-slate-400 text-sm font-medium">
            Cargando registros de facturación...
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 border-b border-gray-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th class="p-4">Nº Factura</th>
                  <th class="p-4">Arrendatario / Inquilino</th>
                  <th class="p-4">Emisión / Vencimiento</th>
                  <th class="p-4 text-right">Monto Total</th>
                  <th class="p-4 text-right">Saldo Pendiente</th>
                  <th class="p-4 text-center">Estado</th>
                  <th class="p-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100 text-xs text-slate-700">
                @for (invoice of billingService.invoices(); track invoice.id) {
                  <tr class="hover:bg-slate-50/80 transition">
                    
                    <!-- Nº Factura -->
                    <td class="p-4 font-bold text-blue-700">
                      {{ invoice.invoiceNumber }}
                    </td>

                    <!-- Inquilino y Contrato -->
                    <td class="p-4">
                      <p class="font-semibold text-slate-900">{{ invoice.tenantName ?? 'N/A' }}</p>
                      <p class="text-[10px] text-slate-400">Contrato: {{ invoice.contractNumber }} | Local: {{ invoice.propertyCode }}</p>
                    </td>

                    <!-- Fechas -->
                    <td class="p-4">
                      <p class="font-medium text-slate-800">Emisión: {{ invoice.issueDate }}</p>
                      <p class="text-[10px] text-red-600 font-semibold">Vence: {{ invoice.dueDate }}</p>
                    </td>

                    <!-- Monto Total -->
                    <td class="p-4 text-right font-bold text-slate-900">
                      {{ invoice.currencySymbol }} {{ invoice.totalAmount | number:'1.2-2' }}
                    </td>

                    <!-- Saldo Pendiente -->
                    <td class="p-4 text-right font-extrabold text-blue-800">
                      {{ invoice.currencySymbol }} {{ invoice.balanceDue | number:'1.2-2' }}
                    </td>

                    <!-- Estado (Badge) -->
                    <td class="p-4 text-center">
                      <span 
                        class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide inline-block"
                        [ngClass]="getStatusBadgeClass(invoice.status)">
                        {{ invoice.statusDisplay ?? invoice.status }}
                      </span>
                    </td>

                    <!-- Acciones -->
                    <td class="p-4 text-center">
                      <div class="flex items-center justify-center gap-1.5">
                        
                        <!-- Botón Descargar PDF -->
                        <button
                          (click)="downloadPdf(invoice)"
                          title="Descargar Factura PDF"
                          class="p-1.5 rounded-lg bg-gray-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 transition">
                          📄
                        </button>

                        <!-- Botón Registrar Pago -->
                        @if (invoice.balanceDue > 0) {
                          <button
                            (click)="openPaymentModal(invoice)"
                            title="Registrar Abono / Pago"
                            class="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[11px] transition shadow-xs">
                            💳 Abonar
                          </button>
                        }

                      </div>
                    </td>

                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="p-8 text-center text-slate-400">
                      No se encontraron facturas o recibos registrados.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }

      </div>

      <!-- Modal para Registro de Pagos -->
      <app-payment-modal
        [isOpen]="isModalOpen()"
        [invoice]="selectedInvoiceForPayment()"
        (close)="closePaymentModal()"
        (paymentSubmitted)="onPaymentSubmitted($event)"
      />

    </div>
  `
})
export class BillingListComponent implements OnInit {
  readonly billingService = inject(BillingService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isModalOpen = signal<boolean>(false);
  readonly selectedInvoiceForPayment = signal<Invoice | null>(null);

  // Formulario reactivo para la barra de filtros
  readonly filterForm = new FormGroup({
    search: new FormControl<string>('', { nonNullable: true }),
    status: new FormControl<InvoiceStatus | ''>('', { nonNullable: true })
  });

  ngOnInit(): void {
    this.loadInvoices();

    // Escucha cambios en los filtros con debounce reactivo
    this.filterForm.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(() => {
      this.loadInvoices();
    });
  }

  loadInvoices(): void {
    const { search, status } = this.filterForm.getRawValue();
    this.billingService.getInvoices(status, search).subscribe();
  }

  openPaymentModal(invoice: Invoice): void {
    this.selectedInvoiceForPayment.set(invoice);
    this.isModalOpen.set(true);
  }

  closePaymentModal(): void {
    this.isModalOpen.set(false);
    this.selectedInvoiceForPayment.set(null);
  }

  onPaymentSubmitted(payload: CreatePaymentPayload): void {
    this.billingService.registerPayment(payload).subscribe({
      next: () => {
        this.closePaymentModal();
        this.loadInvoices(); // Recarga las facturas para refrescar los saldos
      },
      error: (err) => {
        console.error('Error registrando el pago:', err);
      }
    });
  }

  downloadPdf(invoice: Invoice): void {
    this.billingService.downloadInvoicePdf(invoice.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Factura_${invoice.invoiceNumber}.pdf`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    });
  }

  getStatusBadgeClass(status: InvoiceStatus): string {
    switch (status) {
      case 'PAID':
        return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
      case 'PARTIALLY_PAID':
        return 'bg-blue-100 text-blue-800 border border-blue-200';
      case 'PENDING':
        return 'bg-amber-100 text-amber-800 border border-amber-200';
      case 'OVERDUE':
        return 'bg-rose-100 text-rose-800 border border-rose-200';
      case 'CANCELLED':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  }
}