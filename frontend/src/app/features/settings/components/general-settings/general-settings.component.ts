import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { SettingsService } from '../../settings.service';
import { ContractExpirationPolicy } from '../../settings.models';

@Component({
  selector: 'app-general-settings',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Feedback global -->
      @if (feedback()) {
        <div
          [class]="
            feedback()!.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-900 dark:text-emerald-300'
              : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/50 dark:border-red-900 dark:text-red-300'
          "
          class="p-4 rounded-xl border text-sm flex items-center justify-between"
        >
          <span>{{ feedback()!.message }}</span>
          <button
            type="button"
            (click)="feedback.set(null)"
            class="text-xs font-semibold underline ml-4"
          >
            Cerrar
          </button>
        </div>
      }

      @if (isLoading()) {
        <div class="p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Cargando configuración de la empresa...
        </div>
      } @else {
        <!-- SECCIÓN 1: IDENTIFICACIÓN FISCAL DE LA EMPRESA -->
        <form
          [formGroup]="companyForm"
          (ngSubmit)="saveCompanyProfile()"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card p-6"
        >
          <div class="border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
            <h2 class="text-base font-semibold text-slate-900 dark:text-white">
              Identificación Fiscal de la Empresa
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Datos mostrados en encabezados de contratos, recibos de pago y comprobantes PDF.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Razón Social / Nombre Comercial *
              </label>
              <input
                type="text"
                formControlName="name"
                class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Identificación Fiscal (RIF / NIT / CIF) *
              </label>
              <input
                type="text"
                formControlName="tax_id"
                class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Correo Electrónico Corporativo
              </label>
              <input
                type="email"
                formControlName="email"
                class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Teléfono de Contacto
              </label>
              <input
                type="text"
                formControlName="phone"
                class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            <div class="md:col-span-2">
              <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Dirección Fiscal
              </label>
              <textarea
                rows="2"
                formControlName="address"
                class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
              ></textarea>
            </div>
          </div>

          <div class="mt-5 flex justify-end">
            <button
              type="submit"
              [disabled]="companyForm.invalid || isSavingCompany()"
              class="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              {{ isSavingCompany() ? 'Guardando...' : 'Guardar Datos de Empresa' }}
            </button>
          </div>
        </form>

        <!-- SECCIÓN 2: REGLAS OPERATIVAS, COBRANZA Y CORRELATIVOS -->
        <form
          [formGroup]="settingsForm"
          (ngSubmit)="saveOperationalSettings()"
          class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card p-6 space-y-6"
        >
          <!-- Sub-bloque A: Contratos -->
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-white">
              Políticas de Contratos
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
              Define cómo se calcula la fecha de cierre de nuevos contratos de arrendamiento.
            </p>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Política de Vencimiento
                </label>
                <select
                  formControlName="contract_expiration_policy"
                  class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option value="FIXED_YEAR_END">Cierre Fijo al 31 de Diciembre</option>
                  <option value="CUSTOM_MONTHS">Duración Personalizada (en Meses)</option>
                </select>
              </div>

              @if (settingsForm.controls.contract_expiration_policy.value === 'CUSTOM_MONTHS') {
                <div>
                  <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Duración por Defecto (Meses)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    formControlName="default_contract_duration_months"
                    class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              }

              <div class="md:col-span-2">
                <label class="inline-flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    formControlName="auto_expire_contracts"
                    class="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span class="text-sm text-slate-700 dark:text-slate-300">
                    Marcar contratos vencidos automáticamente y liberar inmuebles mediante tarea programada
                  </span>
                </label>
              </div>
            </div>
          </div>

          <hr class="border-slate-200 dark:border-slate-800" />

          <!-- Sub-bloque B: Cobranza y Mora -->
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-white">
              Parámetros de Cobranza y Mora
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
              Se sincronizan automáticamente con la configuración de facturación de la empresa.
            </p>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Moneda Principal Operativa
                </label>
                <select
                  formControlName="default_currency"
                  class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  <option [ngValue]="null">-- Seleccionar moneda --</option>
                  @for (curr of settingsService.currencies(); track curr.id) {
                    <option [ngValue]="curr.id">{{ curr.code }} — {{ curr.name }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Días de Gracia antes de Mora
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  formControlName="grace_days"
                  class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Porcentaje de Mora (%)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  formControlName="default_late_fee_percentage"
                  class="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              <div class="sm:col-span-3">
                <label class="inline-flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    formControlName="auto_apply_late_fees"
                    class="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span class="text-sm text-slate-700 dark:text-slate-300">
                    Aplicar recargo por mora automáticamente al vencer los días de gracia
                  </span>
                </label>
              </div>
            </div>
          </div>

          <hr class="border-slate-200 dark:border-slate-800" />

          <!-- Sub-bloque C: Prefijos Documentales -->
          <div>
            <h2 class="text-base font-semibold text-slate-900 dark:text-white">
              Prefijos de Correlativos Documentales
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
              Identificadores automáticos para numeración interna (máx. 10 caracteres).
            </p>

            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div>
                <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Contratos
                </label>
                <input
                  type="text"
                  maxlength="10"
                  formControlName="contract_prefix"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Órdenes Pago
                </label>
                <input
                  type="text"
                  maxlength="10"
                  formControlName="payment_order_prefix"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Facturas
                </label>
                <input
                  type="text"
                  maxlength="10"
                  formControlName="invoice_prefix"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Gastos
                </label>
                <input
                  type="text"
                  maxlength="10"
                  formControlName="expense_prefix"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Comp. Egreso
                </label>
                <input
                  type="text"
                  maxlength="10"
                  formControlName="expense_payment_prefix"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Mantenimiento
                </label>
                <input
                  type="text"
                  maxlength="10"
                  formControlName="maintenance_order_prefix"
                  class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono uppercase"
                />
              </div>
            </div>
          </div>

          <div class="pt-2 flex justify-end">
            <button
              type="submit"
              [disabled]="settingsForm.invalid || isSavingSettings()"
              class="px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              {{ isSavingSettings() ? 'Guardando parámetros...' : 'Guardar Parámetros Operativos' }}
            </button>
          </div>
        </form>
      }
    </div>
  `,
})
export class GeneralSettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  readonly settingsService = inject(SettingsService);

  readonly isLoading = signal(true);
  readonly isSavingCompany = signal(false);
  readonly isSavingSettings = signal(false);
  readonly feedback = signal<{ type: 'success' | 'error'; message: string } | null>(null);

  readonly companyForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    tax_id: ['', [Validators.required, Validators.maxLength(30)]],
    email: [''],
    phone: [''],
    address: [''],
  });

  readonly settingsForm = this.fb.group({
    contract_expiration_policy: ['FIXED_YEAR_END' as ContractExpirationPolicy, Validators.required],
    default_contract_duration_months: [12, [Validators.required, Validators.min(1)]],
    auto_expire_contracts: [true],
    grace_days: [6, [Validators.required, Validators.min(0)]],
    default_late_fee_percentage: ['0.00', [Validators.required, Validators.min(0)]],
    auto_apply_late_fees: [true],
    default_currency: [null as number | null],
    contract_prefix: ['CTR', Validators.required],
    payment_order_prefix: ['OP', Validators.required],
    invoice_prefix: ['INV', Validators.required],
    expense_prefix: ['EXP', Validators.required],
    expense_payment_prefix: ['CE', Validators.required],
    maintenance_order_prefix: ['OM', Validators.required],
  });

  ngOnInit(): void {
    const companyId = this.authService.activeCompanyId();
    if (!companyId) return;

    forkJoin({
      profile: this.settingsService.getCompanyProfile(companyId),
      settings: this.settingsService.loadCurrentSettings(),
      currencies: this.settingsService.loadCurrencies(),
    }).subscribe({
      next: ({ profile, settings }) => {
        this.companyForm.patchValue({
          name: profile.name,
          tax_id: profile.tax_id,
          email: profile.email ?? '',
          phone: profile.phone ?? '',
          address: profile.address ?? '',
        });

        this.settingsForm.patchValue({
          contract_expiration_policy: settings.contract_expiration_policy,
          default_contract_duration_months: settings.default_contract_duration_months,
          auto_expire_contracts: settings.auto_expire_contracts,
          grace_days: settings.grace_days,
          default_late_fee_percentage: settings.default_late_fee_percentage,
          auto_apply_late_fees: settings.auto_apply_late_fees,
          default_currency: settings.default_currency,
          contract_prefix: settings.contract_prefix,
          payment_order_prefix: settings.payment_order_prefix,
          invoice_prefix: settings.invoice_prefix,
          expense_prefix: settings.expense_prefix,
          expense_payment_prefix: settings.expense_payment_prefix,
          maintenance_order_prefix: settings.maintenance_order_prefix,
        });

        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.feedback.set({
          type: 'error',
          message: 'No se pudieron cargar los datos de configuración de la empresa.',
        });
      },
    });
  }

  saveCompanyProfile(): void {
    const companyId = this.authService.activeCompanyId();
    if (!companyId || this.companyForm.invalid || this.isSavingCompany()) return;

    this.isSavingCompany.set(true);
    this.feedback.set(null);

    this.settingsService
      .updateCompanyProfile(companyId, this.companyForm.getRawValue())
      .subscribe({
        next: () => {
          this.isSavingCompany.set(false);
          this.feedback.set({
            type: 'success',
            message: 'Datos fiscales de la empresa actualizados correctamente.',
          });
        },
        error: () => {
          this.isSavingCompany.set(false);
          this.feedback.set({
            type: 'error',
            message: 'Error al actualizar los datos de la empresa.',
          });
        },
      });
  }

  saveOperationalSettings(): void {
    if (this.settingsForm.invalid || this.isSavingSettings()) return;

    this.isSavingSettings.set(true);
    this.feedback.set(null);

    const raw = this.settingsForm.getRawValue();
    this.settingsService
      .updateCurrentSettings({
        contract_expiration_policy: raw.contract_expiration_policy ?? 'FIXED_YEAR_END',
        default_contract_duration_months: Number(raw.default_contract_duration_months ?? 12),
        auto_expire_contracts: Boolean(raw.auto_expire_contracts),
        grace_days: Number(raw.grace_days ?? 6),
        default_late_fee_percentage: String(raw.default_late_fee_percentage ?? '0.00'),
        auto_apply_late_fees: Boolean(raw.auto_apply_late_fees),
        default_currency: raw.default_currency ?? null,
        contract_prefix: (raw.contract_prefix ?? 'CTR').toUpperCase(),
        payment_order_prefix: (raw.payment_order_prefix ?? 'OP').toUpperCase(),
        invoice_prefix: (raw.invoice_prefix ?? 'INV').toUpperCase(),
        expense_prefix: (raw.expense_prefix ?? 'EXP').toUpperCase(),
        expense_payment_prefix: (raw.expense_payment_prefix ?? 'CE').toUpperCase(),
        maintenance_order_prefix: (raw.maintenance_order_prefix ?? 'OM').toUpperCase(),
      })
      .subscribe({
        next: () => {
          this.isSavingSettings.set(false);
          this.feedback.set({
            type: 'success',
            message: 'Parámetros operativos y de cobranza guardados.',
          });
        },
        error: () => {
          this.isSavingSettings.set(false);
          this.feedback.set({
            type: 'error',
            message: 'Ocurrió un error al guardar los parámetros operativos.',
          });
        },
      });
  }
}