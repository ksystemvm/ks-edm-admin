import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaestrosService } from '../../core/services/maestros.service';
import { AuthService } from '../../core/services/auth.service';
import { CsvImportModalComponent } from '../../shared/components/csv-import-modal.component';
import { Moneda, TasaCambio } from '../../core/models/api.models';

@Component({
  selector: 'app-tasas-cambio',
  standalone: true,
  imports: [CommonModule, FormsModule, CsvImportModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Cabecera -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Monedas y Tasas de Cambio</h1>
          <p class="text-sm text-slate-500">
            Histórico oficial BCV (USD/EUR), Binance P2P (USDT), registro manual e importación CSV
          </p>
        </div>

        @if (auth.puedeEditar()) {
          <div class="flex flex-wrap gap-2.5">
            <button
              (click)="csvModalAbierto.set(true)"
              class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Importar Histórico CSV
            </button>
            <button
              (click)="abrirModalManual()"
              class="rounded-lg border border-indigo-600 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
            >
              + Registro Manual
            </button>
            <button
              (click)="sincronizar()"
              [disabled]="sincronizando()"
              class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {{ sincronizando() ? 'Capturando...' : 'Sincronizar BCV / Binance' }}
            </button>
          </div>
        }
      </div>

      <!-- Catálogo de Monedas -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        @for (m of monedas(); track m.id) {
          <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex items-center justify-between">
            <div>
              <div class="text-lg font-bold text-slate-900">{{ m.codigo }} ({{ m.simbolo }})</div>
              <div class="text-xs text-slate-500">{{ m.nombre }}</div>
            </div>
            @if (m.es_moneda_base) {
              <span class="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Moneda Base
              </span>
            }
          </div>
        }
      </div>

      <!-- Filtros Histórico -->
      <div class="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <select
          [ngModel]="filtroMoneda()"
          (ngModelChange)="filtroMoneda.set($event); cargarTasas()"
          class="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        >
          <option value="">Todas las monedas origen</option>
          @for (m of monedas(); track m.id) {
            <option [value]="m.id">{{ m.codigo }} — {{ m.nombre }}</option>
          }
        </select>

        <select
          [ngModel]="filtroFuente()"
          (ngModelChange)="filtroFuente.set($event); cargarTasas()"
          class="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        >
          <option value="">Todas las fuentes</option>
          <option value="BCV">BCV</option>
          <option value="BINANCE_P2P">Binance P2P</option>
          <option value="MANUAL">Registro Manual</option>
          <option value="CSV">Importación CSV</option>
        </select>
      </div>

      <!-- Tabla Histórico de Tasas -->
      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-4 py-3">Fecha Vigencia</th>
                <th class="px-4 py-3">Par Cambiario</th>
                <th class="px-4 py-3 text-right">Valor Tasa</th>
                <th class="px-4 py-3 text-center">Fuente</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              @for (t of tasas(); track t.id) {
                <tr class="hover:bg-slate-50">
                  <td class="px-4 py-3 whitespace-nowrap font-medium">
                    {{ t.fecha_vigencia | date:'dd/MM/yyyy HH:mm' }}
                  </td>
                  <td class="px-4 py-3 font-semibold text-slate-800">
                    1 {{ t.moneda_origen_codigo }} → {{ t.moneda_destino_codigo }}
                  </td>
                  <td class="px-4 py-3 text-right font-mono font-bold text-slate-900">
                    {{ t.tasa | number:'1.2-6' }}
                  </td>
                  <td class="px-4 py-3 text-center">
                    <span
                      class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      [ngClass]="{
                        'bg-blue-100 text-blue-800': t.fuente === 'BCV',
                        'bg-amber-100 text-amber-800': t.fuente === 'BINANCE_P2P',
                        'bg-slate-200 text-slate-700': t.fuente === 'MANUAL',
                        'bg-purple-100 text-purple-800': t.fuente === 'CSV'
                      }"
                    >
                      {{ t.fuente_display || t.fuente }}
                    </span>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4" class="px-6 py-8 text-center text-slate-400">
                    No hay tasas de cambio registradas.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Registro Manual -->
      @if (modalManualAbierto()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div class="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 class="text-lg font-bold text-slate-900">Registrar Tasa Manual</h3>
              <button (click)="modalManualAbierto.set(false)" class="text-slate-400 text-2xl">&times;</button>
            </div>
            <div class="p-6 space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Moneda Origen</label>
                  <select
                    [ngModel]="formTasa().moneda_origen"
                    (ngModelChange)="patchTasa('moneda_origen', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    @for (m of monedas(); track m.id) {
                      <option [ngValue]="m.id">{{ m.codigo }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Moneda Destino</label>
                  <select
                    [ngModel]="formTasa().moneda_destino"
                    (ngModelChange)="patchTasa('moneda_destino', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    @for (m of monedas(); track m.id) {
                      <option [ngValue]="m.id">{{ m.codigo }}</option>
                    }
                  </select>
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Tasa de Cambio</label>
                <input
                  type="number"
                  step="0.000001"
                  [ngModel]="formTasa().tasa"
                  (ngModelChange)="patchTasa('tasa', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Fecha y Hora de Vigencia</label>
                <input
                  type="datetime-local"
                  [ngModel]="formTasa().fecha_vigencia"
                  (ngModelChange)="patchTasa('fecha_vigencia', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button (click)="modalManualAbierto.set(false)" class="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Cancelar
              </button>
              <button
                (click)="guardarTasaManual()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Guardar Tasa
              </button>
            </div>
          </div>
        </div>
      }

      @if (csvModalAbierto()) {
        <app-csv-import-modal
          titulo="Histórico de Tasas de Cambio"
          endpoint="core/tasas-cambio"
          (cerrar)="csvModalAbierto.set(false)"
          (importado)="cargarTasas()"
        />
      }
    </div>
  `,
})
export class TasasCambioComponent implements OnInit {
  private readonly maestrosService = inject(MaestrosService);
  readonly auth = inject(AuthService);

  readonly monedas = signal<Moneda[]>([]);
  readonly tasas = signal<TasaCambio[]>([]);
  readonly sincronizando = signal(false);

  readonly filtroMoneda = signal('');
  readonly filtroFuente = signal('');

  readonly modalManualAbierto = signal(false);
  readonly csvModalAbierto = signal(false);
  readonly formTasa = signal<Partial<TasaCambio>>({});

  ngOnInit(): void {
    this.maestrosService.listar<Moneda>('core/monedas', { page_size: 50 }).subscribe((res) => {
      this.monedas.set(res.results);
    });
    this.cargarTasas();
  }

  cargarTasas(): void {
    this.maestrosService
      .listar<TasaCambio>('core/tasas-cambio', {
        moneda_origen: this.filtroMoneda(),
        fuente: this.filtroFuente(),
        page_size: 200,
      })
      .subscribe((res) => this.tasas.set(res.results));
  }

  sincronizar(): void {
    this.sincronizando.set(true);
    this.maestrosService.sincronizarTasasAutomaticas().subscribe({
      next: () => {
        this.sincronizando.set(false);
        this.cargarTasas();
      },
      error: () => this.sincronizando.set(false),
    });
  }

  abrirModalManual(): void {
    const usd = this.monedas().find((m) => m.codigo === 'USD');
    const ves = this.monedas().find((m) => m.codigo === 'VES');
    this.formTasa.set({
      moneda_origen: usd?.id,
      moneda_destino: ves?.id,
      tasa: 0,
      fuente: 'MANUAL',
      fecha_vigencia: new Date().toISOString().slice(0, 16),
    });
    this.modalManualAbierto.set(true);
  }

  patchTasa<K extends keyof TasaCambio>(campo: K, valor: TasaCambio[K]): void {
    this.formTasa.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardarTasaManual(): void {
    this.maestrosService.crear<TasaCambio>('core/tasas-cambio', this.formTasa()).subscribe(() => {
      this.modalManualAbierto.set(false);
      this.cargarTasas();
    });
  }
}