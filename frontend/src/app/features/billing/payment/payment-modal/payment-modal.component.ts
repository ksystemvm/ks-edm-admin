import { Component, ChangeDetectionStrategy, input, output, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormControl, AbstractControl, ValidationErrors, ValidatorFn} from '@angular/forms';
import { Invoice, PaymentMethod, CreatePaymentPayload } from '../../../../core/models/billing.model';

/**
 * Validador personalizado para asegurar que el monto no supere el saldo pendiente
 */
export function maxBalanceValidator(maxSupplier: () => number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = Number(control.value);
    const max = maxSupplier();
    if (val && val > max) {
      return { exceedsBalance: { max, actual: val } };
    }
    return null;
  };
}

@Component({
  selector: 'app-payment-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (isOpen()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
        <div class="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden border border-gray-100 animate-fadeIn">
          
          <!-- Encabezado del Modal -->
          <div class="bg-slate-900 text-white px-6 py-4 flex justify-between items-center">
            <div>
              <h3 class="text-base font-bold">Registrar Pago / Abono</h3>
              <p class="text-xs text-slate-400">Factura Nº {{ invoice()?.invoiceNumber }}</p>
            </div>
            <button 
              type="button"
              (click)="closeModal()" 
              class="text-slate-400 hover:text-white text-lg font-semibold transition">
              ✕
            </button>
          </div>

          <!-- Resumen de Saldos -->
          <div class="bg-blue-50/60 p-4 border-b border-blue-100 grid grid-cols-2 gap-4">
            <div>
              <span class="text-xs text-slate-500 font-medium">Monto Total:</span>
              <p class="text-sm font-bold text-slate-800">
                {{ invoice()?.currencySymbol }} {{ invoice()?.totalAmount | number:'1.2-2' }} {{ invoice()?.currencyCode }}
              </p>
            </div>
            <div>
              <span class="text-xs text-slate-500 font-medium">Saldo Pendiente:</span>
              <p class="text-sm font-extrabold text-blue-700">
                {{ invoice()?.currencySymbol }} {{ invoice()?.balanceDue | number:'1.2-2' }} {{ invoice()?.currencyCode }}
              </p>
            </div>
          </div>

          <!-- Formulario Reactivo de Registro -->
          <form [formGroup]="paymentForm" (ngSubmit)="onSubmit()" class="p-6 space-y-4">
            
            <!-- Monto Abonado -->
            <div>
              <label class="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Monto Aportado <span class="text-red-500">*</span>
              </label>
              <div class="relative rounded-lg shadow-sm">
                <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <span class="text-gray-500 font-medium text-xs">{{ invoice()?.currencySymbol ?? '$' }}</span>
                </div>
                <input
                  type="number"
                  step="0.01"
                  formControlName="amountPaid"
                  placeholder="0.00"
                  class="w-full pl-8 pr-12 py-2 text-sm text-gray-800 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"
                  [ngClass]="{'border-red-500 focus:ring-red-500/20 focus:border-red-500': isFieldInvalid('amountPaid')}"
                />
                <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                  <span class="text-gray-400 text-xs font-semibold uppercase">{{ invoice()?.currencyCode ?? 'USD' }}</span>
                </div>
              </div>

              @if (isFieldInvalid('amountPaid')) {
                <p class="text-xs text-red-600 mt-1">
                  @if (paymentForm.controls['amountPaid'].errors?.['required']) {
                    El monto a abonar es obligatorio.
                  } @else if (paymentForm.controls['amountPaid'].errors?.['min']) {
                    El monto debe ser mayor a cero.
                  } @else if (paymentForm.controls['amountPaid'].errors?.['exceedsBalance']) {
                    El monto no puede exceder el saldo pendiente ({{ invoice()?.currencySymbol }} {{ invoice()?.balanceDue | number:'1.2-2' }}).
                  }
                </p>
              }
            </div>

            <!-- Método de Pago -->
            <div>
              <label class="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Método de Pago <span class="text-red-500">*</span>
              </label>
              <select
                formControlName="paymentMethod"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"
                [ngClass]="{'border-red-500': isFieldInvalid('paymentMethod')}">
                <option value="BANK_TRANSFER">Transferencia Bancaria</option>
                <option value="MOBILE_PAYMENT">Pago Móvil / Zelle</option>
                <option value="CASH">Efectivo</option>
                <option value="CREDIT_CARD">Tarjeta de Crédito / Débito</option>
              </select>
              @if (isFieldInvalid('paymentMethod')) {
                <p class="text-xs text-red-600 mt-1">Seleccione un método de pago válido.</p>
              }
            </div>

            <!-- Número de Referencia -->
            <div>
              <label class="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Número de Referencia / Transacción <span class="text-red-500">*</span>
              </label>
              <input
                type="text"
                formControlName="referenceNumber"
                placeholder="Ej. 987654321"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"
                [ngClass]="{'border-red-500': isFieldInvalid('referenceNumber')}"
              />
              @if (isFieldInvalid('referenceNumber')) {
                <p class="text-xs text-red-600 mt-1">Ingrese el número de referencia bancaria.</p>
              }
            </div>

            <!-- Fecha del Pago -->
            <div>
              <label class="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Fecha del Pago <span class="text-red-500">*</span>
              </label>
              <input
                type="date"
                formControlName="paymentDate"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition"
                [ngClass]="{'border-red-500': isFieldInvalid('paymentDate')}"
              />
              @if (isFieldInvalid('paymentDate')) {
                <p class="text-xs text-red-600 mt-1">Ingrese una fecha válida para el pago.</p>
              }
            </div>

            <!-- Adjunto de Comprobante -->
            <div>
              <label class="block text-xs font-semibold text-gray-700 uppercase mb-1">
                Comprobante / Captura de Pantalla
              </label>
              <input
                type="file"
                (change)="onFileSelected($event)"
                accept="image/*,.pdf"
                class="w-full text-xs text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
              />
            </div>

            @if (errorMessage()) {
              <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {{ errorMessage() }}
              </div>
            }

            <!-- Botones de Acción -->
            <div class="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                (click)="closeModal()"
                class="px-4 py-2 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-100 transition">
                Cancelar
              </button>
              <button
                type="submit"
                [disabled]="isSubmitting()"
                class="px-5 py-2 rounded-lg text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition shadow-sm">
                {{ isSubmitting() ? 'Procesando...' : 'Confirmar y Guardar Pago' }}
              </button>
            </div>

          </form>

        </div>
      </div>
    }
  `
})
export class PaymentModalComponent {
  private readonly fb = inject(FormBuilder);

  readonly isOpen = input<boolean>(false);
  readonly invoice = input<Invoice | null>(null);

  readonly close = output<void>();
  readonly paymentSubmitted = output<CreatePaymentPayload>();

  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly selectedFile = signal<File | null>(null);

  // Formulario reactivo estrictamente tipado
  readonly paymentForm: FormGroup = this.fb.group({
    amountPaid: new FormControl<number | null>(null, {
      validators: [
        Validators.required,
        Validators.min(0.01),
        maxBalanceValidator(() => this.invoice()?.balanceDue ?? 0)
      ]
    }),
    paymentMethod: new FormControl<PaymentMethod>('BANK_TRANSFER', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    referenceNumber: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3)]
    }),
    paymentDate: new FormControl<string>(new Date().toISOString().substring(0, 10), {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  constructor() {
    // Sincroniza y reinicia el formulario cuando la factura o el estado del modal cambian
    effect(() => {
      if (this.isOpen() && this.invoice()) {
        const inv = this.invoice()!;
        this.paymentForm.reset({
          amountPaid: inv.balanceDue,
          paymentMethod: 'BANK_TRANSFER',
          referenceNumber: '',
          paymentDate: new Date().toISOString().substring(0, 10)
        });
        this.selectedFile.set(null);
        this.errorMessage.set('');
        this.isSubmitting.set(false);
      }
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const control = this.paymentForm.get(fieldName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onFileSelected(event: Event): void {
    const element = event.target as HTMLInputElement;
    if (element.files && element.files.length > 0) {
      this.selectedFile.set(element.files[0]);
    }
  }

  onSubmit(): void {
    if (this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    const currentInvoice = this.invoice();
    if (!currentInvoice) return;

    this.errorMessage.set('');
    this.isSubmitting.set(true);

    const formValues = this.paymentForm.getRawValue();

    const payload: CreatePaymentPayload = {
      invoice: currentInvoice.id,
      paymentMethod: formValues.paymentMethod,
      amountPaid: formValues.amountPaid,
      currency: currentInvoice.company,
      referenceNumber: formValues.referenceNumber.trim(),
      paymentDate: formValues.paymentDate,
      receiptVoucher: this.selectedFile()
    };

    this.paymentSubmitted.emit(payload);
  }

  closeModal(): void {
    this.paymentForm.reset();
    this.errorMessage.set('');
    this.isSubmitting.set(false);
    this.close.emit();
  }
}