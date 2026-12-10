import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SettingsService } from '../../settings.service';
import { PaymentMethod, PaymentMethodType, Tax } from '../../settings.models';

@Component({
  selector: 'app-billing-catalogs',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- PANEL 1: IMPUESTOS -->
      <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card p-6 space-y-5">
        <div>
          <h2 class="text-base font-semibold text-slate-900 dark:text-white">
            Impuestos de Facturación
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configura alícuotas aplicables al emitir facturas desde órdenes de pago.
          </p>
        </div>

        <form [formGroup]="taxForm" (ngSubmit)="addTax()" class="space-y-3">
          <div class="grid grid-cols-12 gap-2.5">
            <div class="col-span-4">
              <input
                type="text"
                placeholder="Código (IVA)"
                formControlName="code"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono uppercase"
              />
            </div>
            <div class="col-span-5">
              <input
                type="text"
                placeholder="Nombre del impuesto"
                formControlName="name"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
            <div class="col-span-3">
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="% (16.00)"
                formControlName="rate"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
              />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <label class="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                formControlName="applies_to_foreign_currency"
                class="w-4 h-4 rounded border-slate-300 text-brand-600"
              />
              <span>Aplica solo a moneda extranjera (ej. IGTF)</span>
            </label>

            <button
              type="submit"
              [disabled]="taxForm.invalid || isSavingTax()"
              class="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              + Agregar Impuesto
            </button>
          </div>
        </form>

        <div class="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
          @for (tax of settingsService.taxes(); track tax.id) {
            <div class="py-3 flex items-center justify-between gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-mono font-bold text-xs text-slate-900 dark:text-white">
                    {{ tax.code }}
                  </span>
                  <span class="text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {{ tax.rate }}%
                  </span>
                  @if (tax.applies_to_foreign_currency) {
                    <span class="px-2 py-0.5 text-[10px] font-semibold rounded bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      Divisas
                    </span>
                  }
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400">{{ tax.name }}</p>
              </div>

              <button
                type="button"
                (click)="toggleTax(tax)"
                [class]="
                  tax.is_active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900'
                    : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                "
                class="px-2.5 py-1 rounded-full border text-xs font-medium"
              >
                {{ tax.is_active ? 'Activo' : 'Inactivo' }}
              </button>
            </div>
          } @empty {
            <p class="py-6 text-center text-xs text-slate-500">
              No hay impuestos configurados.
            </p>
          }
        </div>
      </section>

      <!-- PANEL 2: FORMAS DE PAGO -->
      <section class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card p-6 space-y-5">
        <div>
          <h2 class="text-base font-semibold text-slate-900 dark:text-white">
            Formas y Cuentas de Pago
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Canales habilitados para recepción de abonos en órdenes de pago.
          </p>
        </div>

        <form [formGroup]="methodForm" (ngSubmit)="addPaymentMethod()" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div class="sm:col-span-5">
              <input
                type="text"
                placeholder="Nombre (ej. Pago Móvil Banesco)"
                formControlName="name"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>

            <div class="sm:col-span-4">
              <select
                formControlName="method_type"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                <option value="TRANSFER">Transferencia</option>
                <option value="MOBILE_PAYMENT">Pago Móvil</option>
                <option value="CASH">Efectivo</option>
                <option value="ZELLE">Zelle</option>
                <option value="CARD">Punto / Tarjeta</option>
                <option value="OTHER">Otro</option>
              </select>
            </div>

            <div class="sm:col-span-3">
              <select
                formControlName="currency"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                <option [ngValue]="null">Moneda</option>
                @for (c of settingsService.currencies(); track c.id) {
                  <option [ngValue]="c.id">{{ c.code }}</option>
                }
              </select>
            </div>

            <div class="sm:col-span-12">
              <input
                type="text"
                placeholder="Datos de cuenta / teléfono / correo receptor (opcional)"
                formControlName="account_details"
                class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <label class="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                formControlName="requires_reference"
                class="w-4 h-4 rounded border-slate-300 text-brand-600"
              />
              <span>Exigir número de referencia</span>
            </label>

            <button
              type="submit"
              [disabled]="methodForm.invalid || isSavingMethod()"
              class="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              + Agregar Forma de Pago
            </button>
          </div>
        </form>

        <div class="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
          @for (pm of settingsService.paymentMethods(); track pm.id) {
            <div class="py-3 flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="font-semibold text-xs text-slate-900 dark:text-white truncate">
                    {{ pm.name }}
                  </span>
                  <span class="px-2 py-0.5 text-[10px] font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {{ getCurrencyCode(pm.currency, pm.currency_code) }}
                  </span>
                </div>
                @if (pm.account_details) {
                  <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {{ pm.account_details }}
                  </p>
                }
              </div>

              <button
                type="button"
                (click)="togglePaymentMethod(pm)"
                [class]="
                  pm.is_active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900'
                    : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                "
                class="px-2.5 py-1 rounded-full border text-xs font-medium shrink-0"
              >
                {{ pm.is_active ? 'Activo' : 'Inactivo' }}
              </button>
            </div>
          } @empty {
            <p class="py-6 text-center text-xs text-slate-500">
              No hay formas de pago registradas.
            </p>
          }
        </div>
      </section>
    </div>
  `,
})
export class BillingCatalogsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly settingsService = inject(SettingsService);

  readonly isSavingTax = signal(false);
  readonly isSavingMethod = signal(false);

  readonly taxForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.maxLength(15)]],
    name: ['', [Validators.required, Validators.maxLength(80)]],
    rate: ['16.00', [Validators.required, Validators.min(0)]],
    applies_to_foreign_currency: [false],
  });

  readonly methodForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    method_type: ['TRANSFER' as PaymentMethodType, Validators.required],
    currency: [null as number | null, Validators.required],
    account_details: [''],
    requires_reference: [true],
  });

  ngOnInit(): void {
    if (this.settingsService.currencies().length === 0) {
      this.settingsService.loadCurrencies().subscribe();
    }
    this.settingsService.loadTaxes().subscribe();
    this.settingsService.loadPaymentMethods().subscribe();
  }

  addTax(): void {
    if (this.taxForm.invalid || this.isSavingTax()) return;
    this.isSavingTax.set(true);

    const raw = this.taxForm.getRawValue();
    this.settingsService
      .createTax({
        code: raw.code.toUpperCase().trim(),
        name: raw.name.trim(),
        rate: String(raw.rate),
        applies_to_foreign_currency: raw.applies_to_foreign_currency,
        is_active: true,
      })
      .subscribe({
        next: () => {
          this.taxForm.reset({
            code: '',
            name: '',
            rate: '16.00',
            applies_to_foreign_currency: false,
          });
          this.isSavingTax.set(false);
        },
        error: () => this.isSavingTax.set(false),
      });
  }

  toggleTax(tax: Tax): void {
    this.settingsService.updateTax(tax.id, { is_active: !tax.is_active }).subscribe();
  }

  addPaymentMethod(): void {
    if (this.methodForm.invalid || this.isSavingMethod()) return;
    this.isSavingMethod.set(true);

    const raw = this.methodForm.getRawValue();
    this.settingsService
      .createPaymentMethod({
        name: raw.name!.trim(),
        method_type: raw.method_type!,
        currency: raw.currency!,
        account_details: raw.account_details?.trim() || null,
        requires_reference: Boolean(raw.requires_reference),
        is_active: true,
      })
      .subscribe({
        next: () => {
          this.methodForm.reset({
            name: '',
            method_type: 'TRANSFER',
            currency: null,
            account_details: '',
            requires_reference: true,
          });
          this.isSavingMethod.set(false);
        },
        error: () => this.isSavingMethod.set(false),
      });
  }

  togglePaymentMethod(pm: PaymentMethod): void {
    this.settingsService
      .updatePaymentMethod(pm.id, { is_active: !pm.is_active })
      .subscribe();
  }

  getCurrencyCode(id: number, fallback?: string): string {
    if (fallback) return fallback;
    return this.settingsService.currencies().find((c) => c.id === id)?.code ?? `#${id}`;
  }
}