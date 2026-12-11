import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaestrosService } from '../../core/services/maestros.service';
import { AuthService } from '../../core/services/auth.service';
import { CsvImportModalComponent } from '../../shared/components/csv-import-modal.component';
import {
  Cliente,
  Contrato,
  ContratoConcepto,
  EstadoContrato,
  Moneda,
  Propiedad,
  TipoConcepto,
} from '../../core/models/api.models';

@Component({
  selector: 'app-contratos',
  standalone: true,
  imports: [CommonModule, FormsModule, CsvImportModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Cabecera -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Contratos y Conceptos de Facturación</h1>
          <p class="text-sm text-slate-500">
            Vigencia de arrendamientos, reglas de mora (día 6 / 5%) y conceptos mensuales multimoneda
          </p>
        </div>

        @if (auth.puedeEditar()) {
          <div class="flex flex-wrap gap-2.5">
            <button
              (click)="abrirCsv('Contratos', 'contratos/contratos')"
              class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Importar Contratos CSV
            </button>
            <button
              (click)="abrirCsv('Conceptos de Contratos', 'contratos/contrato-conceptos')"
              class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Importar Conceptos CSV
            </button>
            <button
              (click)="abrirModalContrato()"
              class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              + Nuevo Contrato
            </button>
          </div>
        }
      </div>

      <!-- Filtros -->
      <div class="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <input
          type="text"
          [ngModel]="filtroBusqueda()"
          (ngModelChange)="filtroBusqueda.set($event)"
          (keyup.enter)="cargarContratos()"
          placeholder="Buscar por código, inquilino, RIF o local..."
          class="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        />
        <select
          [ngModel]="filtroEstado()"
          (ngModelChange)="filtroEstado.set($event); cargarContratos()"
          class="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          <option value="ACTIVO">Activos</option>
          <option value="BORRADOR">Borradores</option>
          <option value="VENCIDO">Vencidos</option>
          <option value="RESCINDIDO">Rescindidos</option>
        </select>
        <button
          (click)="cargarContratos()"
          class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Filtrar
        </button>
      </div>

      <!-- Tabla de Contratos -->
      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-4 py-3">Contrato / Local</th>
                <th class="px-4 py-3">Inquilino (Cliente)</th>
                <th class="px-4 py-3">Vigencia</th>
                <th class="px-4 py-3">Conceptos Mensuales Activos</th>
                <th class="px-4 py-3 text-center">Mora</th>
                <th class="px-4 py-3 text-center">Estado</th>
                @if (auth.puedeEditar()) {
                  <th class="px-4 py-3 text-right">Acciones</th>
                }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              @for (c of contratos(); track c.id) {
                <tr class="hover:bg-slate-50 align-top">
                  <td class="px-4 py-3">
                    <div class="font-bold text-slate-900">{{ c.codigo_contrato }}</div>
                    <div class="text-xs font-medium text-indigo-600">{{ c.propiedad_codigo }}</div>
                  </td>
                  <td class="px-4 py-3">
                    <div class="font-medium text-slate-900">{{ c.cliente_razon_social }}</div>
                    <div class="text-xs text-slate-500">{{ c.cliente_rif }}</div>
                  </td>
                  <td class="px-4 py-3 text-xs whitespace-nowrap">
                    <div>Inicio: <strong>{{ c.fecha_inicio }}</strong></div>
                    <div class="text-slate-500">Fin: {{ c.fecha_fin || 'Indefinido' }}</div>
                  </td>
                  <td class="px-4 py-3 text-xs">
                    <div class="space-y-1">
                      @for (con of c.conceptos; track con.id) {
                        @if (con.activo) {
                          <div class="flex items-center justify-between gap-2 rounded bg-slate-100 px-2 py-1">
                            <span class="font-medium text-slate-700">{{ con.tipo_concepto_nombre }}</span>
                            <span class="font-bold text-slate-900">
                              {{ con.moneda_simbolo }} {{ con.monto | number:'1.2-2' }}
                            </span>
                          </div>
                        }
                      } @empty {
                        <span class="text-amber-600">Sin conceptos configurados</span>
                      }
                    </div>
                  </td>
                  <td class="px-4 py-3 text-center text-xs">
                    <div>{{ c.porcentaje_mora }}% (Día {{ c.dia_corte_mora }})</div>
                    @if (c.porcentaje_exencion_mora > 0) {
                      <div class="text-[11px] text-emerald-700">Umbral: {{ c.porcentaje_exencion_mora }}%</div>
                    }
                  </td>
                  <td class="px-4 py-3 text-center">
                    <span
                      class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      [ngClass]="{
                        'bg-emerald-100 text-emerald-800': c.estado === 'ACTIVO',
                        'bg-slate-200 text-slate-700': c.estado === 'BORRADOR',
                        'bg-amber-100 text-amber-800': c.estado === 'VENCIDO',
                        'bg-rose-100 text-rose-800': c.estado === 'RESCINDIDO'
                      }"
                    >
                      {{ c.estado_display || c.estado }}
                    </span>
                  </td>
                  @if (auth.puedeEditar()) {
                    <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      <button
                        (click)="abrirModalConceptos(c)"
                        class="rounded border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        Conceptos ({{ c.conceptos.length }})
                      </button>
                      <button
                        (click)="abrirModalContrato(c)"
                        class="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Editar
                      </button>
                    </td>
                  }
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="px-6 py-8 text-center text-slate-400">
                    No se encontraron contratos registrados.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Crear / Editar Contrato -->
      @if (modalContratoAbierto()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div class="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 class="text-lg font-bold text-slate-900">
                {{ contratoEditandoId() ? 'Editar Contrato' : 'Nuevo Contrato de Arrendamiento' }}
              </h3>
              <button (click)="modalContratoAbierto.set(false)" class="text-slate-400 hover:text-slate-600 text-2xl">
                &times;
              </button>
            </div>

            <div class="p-6 space-y-4">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Código de Contrato</label>
                  <input
                    type="text"
                    [ngModel]="formContrato().codigo_contrato"
                    (ngModelChange)="patchContrato('codigo_contrato', $event)"
                    placeholder="Ej: CTR-2026-001"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Estado</label>
                  <select
                    [ngModel]="formContrato().estado"
                    (ngModelChange)="patchContrato('estado', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="ACTIVO">Activo (Marca local como Alquilado)</option>
                    <option value="BORRADOR">Borrador</option>
                    <option value="VENCIDO">Vencido</option>
                    <option value="RESCINDIDO">Rescindido</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Cliente / Inquilino</label>
                  <select
                    [ngModel]="formContrato().cliente"
                    (ngModelChange)="patchContrato('cliente', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option [ngValue]="null">Seleccione cliente...</option>
                    @for (cli of clientes(); track cli.id) {
                      <option [ngValue]="cli.id">{{ cli.razon_social }} ({{ cli.rif_cedula }})</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Propiedad / Local</label>
                  <select
                    [ngModel]="formContrato().propiedad"
                    (ngModelChange)="patchContrato('propiedad', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option [ngValue]="null">Seleccione propiedad...</option>
                    @for (prop of propiedades(); track prop.id) {
                      <option [ngValue]="prop.id">
                        {{ prop.codigo_identificador }} — {{ prop.tipo_nombre }} ({{ prop.estado_display }})
                      </option>
                    }
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Fecha de Inicio</label>
                  <input
                    type="date"
                    [ngModel]="formContrato().fecha_inicio"
                    (ngModelChange)="patchContrato('fecha_inicio', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Fecha Finalización (Opcional)</label>
                  <input
                    type="date"
                    [ngModel]="formContrato().fecha_fin"
                    (ngModelChange)="patchContrato('fecha_fin', $event || null)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">% Mora</label>
                  <input
                    type="number"
                    step="0.01"
                    [ngModel]="formContrato().porcentaje_mora"
                    (ngModelChange)="patchContrato('porcentaje_mora', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Día Corte Mora</label>
                  <input
                    type="number"
                    min="1"
                    max="28"
                    [ngModel]="formContrato().dia_corte_mora"
                    (ngModelChange)="patchContrato('dia_corte_mora', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">% Abono Exención</label>
                  <input
                    type="number"
                    step="0.01"
                    [ngModel]="formContrato().porcentaje_exencion_mora"
                    (ngModelChange)="patchContrato('porcentaje_exencion_mora', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Observaciones</label>
                <textarea
                  rows="2"
                  [ngModel]="formContrato().observaciones"
                  (ngModelChange)="patchContrato('observaciones', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                ></textarea>
              </div>
            </div>

            <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                (click)="modalContratoAbierto.set(false)"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                [disabled]="guardando()"
                (click)="guardarContrato()"
                class="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {{ guardando() ? 'Guardando...' : 'Guardar Contrato' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Modal de Conceptos Variables del Contrato -->
      @if (contratoConceptosActivo(); as ctr) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
          <div class="w-full max-w-3xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-8">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <div>
                <h3 class="text-lg font-bold text-slate-900">
                  Conceptos Mensuales — {{ ctr.codigo_contrato }}
                </h3>
                <p class="text-xs text-slate-500">{{ ctr.cliente_razon_social }} · {{ ctr.propiedad_codigo }}</p>
              </div>
              <button (click)="contratoConceptosActivo.set(null)" class="text-slate-400 hover:text-slate-600 text-2xl">
                &times;
              </button>
            </div>

            <div class="p-6 space-y-5">
              <!-- Formulario agregar concepto -->
              <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <h4 class="text-xs font-bold uppercase text-slate-700">Agregar Nuevo Concepto Recurrente</h4>
                <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600 mb-1">Tipo de Concepto</label>
                    <select
                      [ngModel]="nuevoConcepto().tipo_concepto"
                      (ngModelChange)="onCambiarTipoConcepto($event)"
                      class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option [ngValue]="null">Seleccione...</option>
                      @for (tc of tiposConcepto(); track tc.id) {
                        <option [ngValue]="tc.id">{{ tc.nombre }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600 mb-1">Moneda</label>
                    <select
                      [ngModel]="nuevoConcepto().moneda"
                      (ngModelChange)="patchConcepto('moneda', $event)"
                      class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      @for (m of monedas(); track m.id) {
                        <option [ngValue]="m.id">{{ m.codigo }} ({{ m.simbolo }})</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600 mb-1">Monto Mensual</label>
                    <input
                      type="number"
                      step="0.01"
                      [ngModel]="nuevoConcepto().monto"
                      (ngModelChange)="patchConcepto('monto', $event)"
                      class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600 mb-1">Inicio Vigencia</label>
                    <input
                      type="date"
                      [ngModel]="nuevoConcepto().fecha_inicio"
                      (ngModelChange)="patchConcepto('fecha_inicio', $event)"
                      class="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label class="inline-flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      [ngModel]="nuevoConcepto().aplica_mora"
                      (ngModelChange)="patchConcepto('aplica_mora', $event)"
                      class="rounded border-slate-300 text-indigo-600"
                    />
                    Sujeto a penalización por mora (5% tras día corte)
                  </label>
                  <button
                    (click)="agregarConceptoAContrato()"
                    [disabled]="!nuevoConcepto().tipo_concepto || nuevoConcepto().monto <= 0"
                    class="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    + Añadir Concepto
                  </button>
                </div>
              </div>

              <!-- Listado de conceptos existentes -->
              <div class="overflow-hidden rounded-lg border border-slate-200">
                <table class="w-full text-left text-xs">
                  <thead class="bg-slate-50 uppercase text-slate-500">
                    <tr>
                      <th class="px-3 py-2">Concepto</th>
                      <th class="px-3 py-2 text-right">Monto</th>
                      <th class="px-3 py-2">Vigencia</th>
                      <th class="px-3 py-2 text-center">Mora</th>
                      <th class="px-3 py-2 text-center">Estado</th>
                      <th class="px-3 py-2 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200">
                    @for (item of ctr.conceptos; track item.id) {
                      <tr>
                        <td class="px-3 py-2 font-semibold text-slate-800">{{ item.tipo_concepto_nombre }}</td>
                        <td class="px-3 py-2 text-right font-bold">
                          {{ item.moneda_simbolo }} {{ item.monto | number:'1.2-2' }} ({{ item.moneda_codigo }})
                        </td>
                        <td class="px-3 py-2">
                          {{ item.fecha_inicio }} → {{ item.fecha_fin || 'Actualidad' }}
                        </td>
                        <td class="px-3 py-2 text-center">{{ item.aplica_mora ? 'Sí' : 'No' }}</td>
                        <td class="px-3 py-2 text-center">
                          <span
                            class="rounded px-2 py-0.5 text-[11px] font-semibold"
                            [ngClass]="item.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'"
                          >
                            {{ item.activo ? 'Activo' : 'Inactivo' }}
                          </span>
                        </td>
                        <td class="px-3 py-2 text-right">
                          <button
                            (click)="toggleActivoConcepto(item)"
                            class="text-indigo-600 hover:underline font-medium"
                          >
                            {{ item.activo ? 'Desactivar' : 'Activar' }}
                          </button>
                        </td>
                      </tr>
                    } @empty {
                      <tr>
                        <td colspan="6" class="px-4 py-4 text-center text-slate-400">
                          Este contrato aún no tiene conceptos registrados.
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Modal Importación CSV -->
      @if (csvModalConfig(); as cfg) {
        <app-csv-import-modal
          [titulo]="cfg.titulo"
          [endpoint]="cfg.endpoint"
          (cerrar)="csvModalConfig.set(null)"
          (importado)="cargarContratos()"
        />
      }
    </div>
  `,
})
export class ContratosComponent implements OnInit {
  private readonly maestrosService = inject(MaestrosService);
  readonly auth = inject(AuthService);

  readonly contratos = signal<Contrato[]>([]);
  readonly clientes = signal<Cliente[]>([]);
  readonly propiedades = signal<Propiedad[]>([]);
  readonly tiposConcepto = signal<TipoConcepto[]>([]);
  readonly monedas = signal<Moneda[]>([]);

  readonly filtroBusqueda = signal('');
  readonly filtroEstado = signal('');
  readonly guardando = signal(false);

  readonly modalContratoAbierto = signal(false);
  readonly contratoEditandoId = signal<number | null>(null);
  readonly formContrato = signal<Partial<Contrato>>({});

  readonly contratoConceptosActivo = signal<Contrato | null>(null);
  readonly nuevoConcepto = signal<{
    tipo_concepto: number | null;
    moneda: number | null;
    monto: number;
    fecha_inicio: string;
    aplica_mora: boolean;
  }>({
    tipo_concepto: null,
    moneda: null,
    monto: 0,
    fecha_inicio: new Date().toISOString().slice(0, 10),
    aplica_mora: true,
  });

  readonly csvModalConfig = signal<{ titulo: string; endpoint: string } | null>(null);

  ngOnInit(): void {
    this.cargarContratos();
    this.cargarCatalogos();
  }

  cargarContratos(): void {
    this.maestrosService
      .listar<Contrato>('contratos/contratos', {
        search: this.filtroBusqueda(),
        estado: this.filtroEstado(),
        page_size: 200,
      })
      .subscribe((res) => {
        this.contratos.set(res.results);
        const activo = this.contratoConceptosActivo();
        if (activo) {
          const actualizado = res.results.find((c) => c.id === activo.id) ?? null;
          this.contratoConceptosActivo.set(actualizado);
        }
      });
  }

  cargarCatalogos(): void {
    this.maestrosService
      .listar<Cliente>('terceros/clientes', { page_size: 500, activo: 'true' })
      .subscribe((res) => this.clientes.set(res.results));

    this.maestrosService
      .listar<Propiedad>('inmuebles/propiedades', { page_size: 500 })
      .subscribe((res) => this.propiedades.set(res.results));

    this.maestrosService
      .listar<TipoConcepto>('contratos/tipos-concepto', { page_size: 100 })
      .subscribe((res) => this.tiposConcepto.set(res.results));

    this.maestrosService
      .listar<Moneda>('core/monedas', { page_size: 50, activa: 'true' })
      .subscribe((res) => {
        this.monedas.set(res.results);
        const usd = res.results.find((m) => m.es_moneda_base) ?? res.results[0];
        if (usd) {
          this.patchConcepto('moneda', usd.id);
        }
      });
  }

  abrirModalContrato(contrato?: Contrato): void {
    if (contrato) {
      this.contratoEditandoId.set(contrato.id);
      this.formContrato.set({ ...contrato });
    } else {
      this.contratoEditandoId.set(null);
      this.formContrato.set({
        codigo_contrato: '',
        cliente: undefined,
        propiedad: undefined,
        fecha_inicio: new Date().toISOString().slice(0, 10),
        fecha_fin: null,
        estado: 'ACTIVO' as EstadoContrato,
        porcentaje_mora: 5,
        dia_corte_mora: 6,
        porcentaje_exencion_mora: 70,
        observaciones: '',
      });
    }
    this.modalContratoAbierto.set(true);
  }

  patchContrato<K extends keyof Contrato>(campo: K, valor: Contrato[K]): void {
    this.formContrato.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardarContrato(): void {
    this.guardando.set(true);
    const id = this.contratoEditandoId();
    const payload = this.formContrato();

    const peticion$ = id
      ? this.maestrosService.actualizar<Contrato>('contratos/contratos', id, payload)
      : this.maestrosService.crear<Contrato>('contratos/contratos', payload);

    peticion$.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalContratoAbierto.set(false);
        this.cargarContratos();
        this.cargarCatalogos();
      },
      error: () => this.guardando.set(false),
    });
  }

  abrirModalConceptos(contrato: Contrato): void {
    this.contratoConceptosActivo.set(contrato);
    this.nuevoConcepto.update((prev) => ({
      ...prev,
      tipo_concepto: null,
      monto: 0,
      fecha_inicio: contrato.fecha_inicio,
    }));
  }

  onCambiarTipoConcepto(tipoId: number | null): void {
    const tipo = this.tiposConcepto().find((t) => t.id === tipoId);
    this.nuevoConcepto.update((prev) => ({
      ...prev,
      tipo_concepto: tipoId,
      aplica_mora: tipo ? tipo.aplica_mora_por_defecto : true,
    }));
  }

  patchConcepto<K extends keyof ReturnType<typeof this.nuevoConcepto>>(
    campo: K,
    valor: ReturnType<typeof this.nuevoConcepto>[K]
  ): void {
    this.nuevoConcepto.update((prev) => ({ ...prev, [campo]: valor }));
  }

  agregarConceptoAContrato(): void {
    const ctr = this.contratoConceptosActivo();
    const datos = this.nuevoConcepto();
    if (!ctr || !datos.tipo_concepto || !datos.moneda || datos.monto <= 0) return;

    this.maestrosService
      .crear<ContratoConcepto>('contratos/contrato-conceptos', {
        contrato: ctr.id,
        tipo_concepto: datos.tipo_concepto,
        moneda: datos.moneda,
        monto: datos.monto,
        fecha_inicio: datos.fecha_inicio,
        aplica_mora: datos.aplica_mora,
        activo: true,
      })
      .subscribe(() => {
        this.patchConcepto('monto', 0);
        this.cargarContratos();
      });
  }

  toggleActivoConcepto(concepto: ContratoConcepto): void {
    this.maestrosService
      .actualizar<ContratoConcepto>('contratos/contrato-conceptos', concepto.id, {
        activo: !concepto.activo,
      })
      .subscribe(() => this.cargarContratos());
  }

  abrirCsv(titulo: string, endpoint: string): void {
    this.csvModalConfig.set({ titulo, endpoint });
  }
}