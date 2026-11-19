import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SettingsService } from '../../settings.service';
import { Currency } from '../../settings.models';

@Component({
  selector: 'app-currencies-rates',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <!-- COLUMNA IZQUIERDA: MONEDAS DE LA EMPRESA -->
      <section class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card p-6 space-y-5">
        <div>
          <h2 class="text-base font-semibold text-slate-900 dark:text-white">
            Monedas Operativas
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monedas habilitadas para cánones, facturación y pagos.
          </p>
        </div>

        <form [formGroup]="currencyForm" (ngSubmit)="addCurrency()" class="grid grid-cols-12 gap-2.5">
          <div class="col-span-4">
            <input
              type="text"
              maxlength="6"
              placeholder="Código (USD)"
              formControlName="code"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono uppercase"
            />
          </div>
          <div class="col-span-3">
            <input
              type="text"
              maxlength="5"
              placeholder="Símbolo ($)"
              formControlName="symbol"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>
          <div class="col-span-5">
            <input
              type="text"
              placeholder="Nombre (Dólar)"
              formControlName="name"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>
          <div class="col-span-12 flex justify-end">
            <button
              type="submit"
              [disabled]="currencyForm.invalid || isSubmittingCurrency()"
              class="w-full sm:w-auto px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              + Agregar Moneda
            </button>
          </div>
        </form>

        <div class="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
          @for (curr of settingsService.currencies(); track curr.id) {
            <div class="py-3 flex items-center justify-between gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-mono font-bold text-sm text-slate-900 dark:text-white">
                    {{ curr.code }}
                  </span>
                  <span class="px-2 py-0.5 text-xs rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {{ curr.symbol }}
                  </span>
                </div>
                <p class="text-xs text-slate-500 dark:text-slate-400">{{ curr.name }}</p>
              </div>

              <button
                type="button"
                (click)="toggleCurrencyStatus(curr)"
                [class]="
                  curr.is_active
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900'
                    : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                "
                class="px-2.5 py-1 rounded-full border text-xs font-medium transition-colors"
              >
                {{ curr.is_active ? 'Activa' : 'Inactiva' }}
              </button>
            </div>
          } @empty {
            <p class="py-6 text-center text-xs text-slate-500">
              No hay monedas registradas en esta empresa.
            </p>
          }
        </div>
      </section>

      <!-- COLUMNA DERECHA: TASAS DE CAMBIO -->
      <section class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card p-6 space-y-5">
        <div>
          <h2 class="text-base font-semibold text-slate-900 dark:text-white">
            Registro de Tasas de Cambio
          </h2>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tasas oficiales aplicadas en órdenes de pago multimoneda y conversión de cargos.
          </p>
        </div>

        @if (rateError()) {
          <div class="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {{ rateError() }}
          </div>
        }

        <form [formGroup]="rateForm" (ngSubmit)="addExchangeRate()" class="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div class="sm:col-span-3">
            <label class="block text-[11px] font-medium text-slate-500 mb-1">Origen</label>
            <select
              formControlName="from_currency"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              <option [ngValue]="null">Moneda</option>
              @for (c of settingsService.currencies(); track c.id) {
                <option [ngValue]="c.id">{{ c.code }}</option>
              }
            </select>
          </div>

          <div class="sm:col-span-3">
            <label class="block text-[11px] font-medium text-slate-500 mb-1">Destino</label>
            <select
              formControlName="to_currency"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              <option [ngValue]="null">Moneda</option>
              @for (c of settingsService.currencies(); track c.id) {
                <option [ngValue]="c.id">{{ c.code }}</option>
              }
            </select>
          </div>

          <div class="sm:col-span-3">
            <label class="block text-[11px] font-medium text-slate-500 mb-1">Tasa</label>
            <input
              type="number"
              step="0.0001"
              min="0.0001"
              placeholder="0.0000"
              formControlName="rate"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>

          <div class="sm:col-span-3">
            <label class="block text-[11px] font-medium text-slate-500 mb-1">Fecha Vigencia</label>
            <input
              type="date"
              formControlName="effective_date"
              class="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>

          <div class="sm:col-span-12 flex justify-end">
            <button
              type="submit"
              [disabled]="rateForm.invalid || isSubmittingRate()"
              class="w-full sm:w-auto px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              {{ isSubmittingRate() ? 'Registrando...' : 'Registrar Nueva Tasa' }}
            </button>
          </div>
        </form>

        <!-- Vista Escritorio (Tabla) -->
        <div class="hidden md:block overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table class="w-full text-left border-collapse text-xs">
            <thead class="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase">
              <tr>
                <th class="py-2.5 px-3.5 font-semibold">Par</th>
                <th class="py-2.5 px-3.5 font-semibold">Tasa</th>
                <th class="py-2.5 px-3.5 font-semibold">Fecha</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 dark:divide-slate-800">
              @for (item of settingsService.exchangeRates(); track item.id) {
                <tr>
                  <td class="py-2.5 px-3.5 font-mono font-semibold text-slate-900 dark:text-white">
                    {{ getCurrencyCode(item.from_currency, item.from_currency_code) }} →
                    {{ getCurrencyCode(item.to_currency, item.to_currency_code) }}
                  </td>
                  <td class="py-2.5 px-3.5 font-mono text-brand-600 dark:text-brand-400 font-semibold">
                    {{ item.rate }}
                  </td>
                  <td class="py-2.5 px-3.5 text-slate-500 dark:text-slate-400">
                    {{ item.effective_date }}
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="3" class="py-6 text-center text-slate-500">
                    Sin tasas de cambio registradas.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Vista Móvil (Tarjetas apiladas) -->
        <div class="grid grid-cols-1 gap-2.5 md:hidden">
          @for (item of settingsService.exchangeRates(); track item.id) {
            <div class="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p class="font-mono font-bold text-xs text-slate-900 dark:text-white">
                  {{ getCurrencyCode(item.from_currency, item.from_currency_code) }} →
                  {{ getCurrencyCode(item.to_currency, item.to_currency_code) }}
                </p>
                <p class="text-[11px] text-slate-500 mt-0.5">{{ item.effective_date }}</p>
              </div>
              <span class="font-mono font-bold text-sm text-brand-600 dark:text-brand-400">
                {{ item.rate }}
              </span>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class CurrenciesRatesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly settingsService = inject(SettingsService);

  readonly isSubmittingCurrency = signal(false);
  readonly isSubmittingRate = signal(false);
  readonly rateError = signal<string | null>(null);

  readonly currencyForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.maxLength(6)]],
    symbol: ['', [Validators.required, Validators.maxLength(5)]],
    name: ['', [Validators.required, Validators.maxLength(60)]],
  });

  readonly rateForm = this.fb.group({
    from_currency: [null as number | null, Validators.required],
    to_currency: [null as number | null, Validators.required],
    rate: ['', [Validators.required, Validators.min(0.0001)]],
    effective_date: [new Date().toISOString().slice(0, 10), Validators.required],
  });

  ngOnInit(): void {
    this.settingsService.loadCurrencies().subscribe();
    this.settingsService.loadExchangeRates().subscribe();
  }

  addCurrency(): void {
    if (this.currencyForm.invalid || this.isSubmittingCurrency()) return;
    this.isSubmittingCurrency.set(true);

    const raw = this.currencyForm.getRawValue();
    this.settingsService
      .createCurrency({
        code: raw.code.toUpperCase().trim(),
        symbol: raw.symbol.trim(),
        name: raw.name.trim(),
        is_active: true,
      })
      .subscribe({
        next: () => {
          this.currencyForm.reset();
          this.isSubmittingCurrency.set(false);
        },
        error: () => this.isSubmittingCurrency.set(false),
      });
  }

  toggleCurrencyStatus(curr: Currency): void {
    this.settingsService
      .updateCurrency(curr.id, { is_active: !curr.is_active })
      .subscribe();
  }

  addExchangeRate(): void {
    if (this.rateForm.invalid || this.isSubmittingRate()) return;
    const raw = this.rateForm.getRawValue();

    if (raw.from_currency === raw.to_currency) {
      this.rateError.set('La moneda de origen y destino deben ser diferentes.');
      return;
    }

    this.rateError.set(null);
    this.isSubmittingRate.set(true);

    this.settingsService
      .createExchangeRate({
        from_currency: raw.from_currency!,
        to_currency: raw.to_currency!,
        rate: String(raw.rate),
        effective_date: raw.effective_date!,
      })
      .subscribe({
        next: () => {
          this.rateForm.patchValue({ rate: '' });
          this.isSubmittingRate.set(false);
        },
        error: () => {
          this.isSubmittingRate.set(false);
          this.rateError.set('No se pudo registrar la tasa de cambio.');
        },
      });
  }

  getCurrencyCode(id: number, fallback?: string): string {
    if (fallback) return fallback;
    return this.settingsService.currencies().find((c) => c.id === id)?.code ?? `#${id}`;
  }
}