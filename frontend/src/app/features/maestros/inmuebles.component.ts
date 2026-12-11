import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaestrosService } from '../../core/services/maestros.service';
import { AuthService } from '../../core/services/auth.service';
import { CsvImportModalComponent } from '../../shared/components/csv-import-modal.component';
import {
  Contacto,
  Edificio,
  EstadoPropiedad,
  Piso,
  Propiedad,
  TipoPropiedad,
} from '../../core/models/api.models';

@Component({
  selector: 'app-inmuebles',
  standalone: true,
  imports: [CommonModule, FormsModule, CsvImportModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Cabecera -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Edificio, Pisos y Propiedades</h1>
          <p class="text-sm text-slate-500">
            Control de Locales Comerciales, Stands/Kioskos, Oficinas y niveles del inmueble
          </p>
        </div>

        @if (auth.puedeEditar()) {
          <div class="flex flex-wrap gap-2.5">
            @if (tabActiva() === 'PROPIEDADES') {
              <button
                (click)="csvModalConfig.set({ titulo: 'Propiedades', endpoint: 'inmuebles/propiedades' })"
                class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Importar Propiedades CSV
              </button>
              <button
                (click)="abrirModalPropiedad()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                + Nueva Propiedad
              </button>
            } @else if (tabActiva() === 'PISOS') {
              <button
                (click)="csvModalConfig.set({ titulo: 'Pisos / Niveles', endpoint: 'inmuebles/pisos' })"
                class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Importar Pisos CSV
              </button>
              <button
                (click)="abrirModalPiso()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                + Nuevo Piso
              </button>
            }
          </div>
        }
      </div>

      <!-- Pestañas -->
      <div class="flex gap-2 border-b border-slate-200">
        <button
          (click)="tabActiva.set('PROPIEDADES')"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [ngClass]="
            tabActiva() === 'PROPIEDADES'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          "
        >
          Propiedades ({{ propiedades().length }})
        </button>
        <button
          (click)="tabActiva.set('PISOS')"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [ngClass]="
            tabActiva() === 'PISOS'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          "
        >
          Pisos y Niveles ({{ pisos().length }})
        </button>
        <button
          (click)="tabActiva.set('EDIFICIO')"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [ngClass]="
            tabActiva() === 'EDIFICIO'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          "
        >
          Ficha del Edificio y Tipos
        </button>
      </div>

      <!-- TAB 1: PROPIEDADES -->
      @if (tabActiva() === 'PROPIEDADES') {
        <div class="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <input
            type="text"
            [ngModel]="filtroCodigo()"
            (ngModelChange)="filtroCodigo.set($event)"
            (keyup.enter)="cargarPropiedades()"
            placeholder="Buscar código (ej. L-101, K-04)..."
            class="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
          />
          <select
            [ngModel]="filtroPiso()"
            (ngModelChange)="filtroPiso.set($event); cargarPropiedades()"
            class="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Todos los pisos</option>
            @for (p of pisos(); track p.id) {
              <option [value]="p.id">{{ p.numero_nivel }}</option>
            }
          </select>
          <select
            [ngModel]="filtroTipo()"
            (ngModelChange)="filtroTipo.set($event); cargarPropiedades()"
            class="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Todos los tipos</option>
            @for (t of tiposPropiedad(); track t.id) {
              <option [value]="t.id">{{ t.nombre }}</option>
            }
          </select>
          <select
            [ngModel]="filtroEstado()"
            (ngModelChange)="filtroEstado.set($event); cargarPropiedades()"
            class="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Todos los estados</option>
            <option value="DISPONIBLE">Disponible</option>
            <option value="ALQUILADO">Alquilado</option>
            <option value="MANTENIMIENTO">Mantenimiento</option>
            <option value="INACTIVO">Inactivo</option>
          </select>
        </div>

        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th class="px-4 py-3">Código</th>
                  <th class="px-4 py-3">Piso / Nivel</th>
                  <th class="px-4 py-3">Tipo</th>
                  <th class="px-4 py-3 text-right">Área (m²)</th>
                  <th class="px-4 py-3 text-center">Estado</th>
                  <th class="px-4 py-3">Observaciones</th>
                  @if (auth.puedeEditar()) {
                    <th class="px-4 py-3 text-right">Acción</th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                @for (prop of propiedades(); track prop.id) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3 font-bold text-slate-900">{{ prop.codigo_identificador }}</td>
                    <td class="px-4 py-3">{{ prop.piso_nivel }}</td>
                    <td class="px-4 py-3">{{ prop.tipo_nombre }}</td>
                    <td class="px-4 py-3 text-right">{{ prop.area_m2 | number:'1.2-2' }} m²</td>
                    <td class="px-4 py-3 text-center">
                      <span
                        class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        [ngClass]="{
                          'bg-emerald-100 text-emerald-800': prop.estado === 'DISPONIBLE',
                          'bg-indigo-100 text-indigo-800': prop.estado === 'ALQUILADO',
                          'bg-amber-100 text-amber-800': prop.estado === 'MANTENIMIENTO',
                          'bg-slate-200 text-slate-600': prop.estado === 'INACTIVO'
                        }"
                      >
                        {{ prop.estado_display || prop.estado }}
                      </span>
                    </td>
                    <td class="px-4 py-3 text-xs text-slate-500 max-w-xs truncate">{{ prop.observaciones || '—' }}</td>
                    @if (auth.puedeEditar()) {
                      <td class="px-4 py-3 text-right">
                        <button
                          (click)="abrirModalPropiedad(prop)"
                          class="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Editar
                        </button>
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="px-6 py-8 text-center text-slate-400">Sin propiedades registradas.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 2: PISOS -->
      @if (tabActiva() === 'PISOS') {
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-4 py-3">Orden</th>
                <th class="px-4 py-3">Nivel / Piso</th>
                <th class="px-4 py-3">Edificio</th>
                <th class="px-4 py-3">Descripción</th>
                @if (auth.puedeEditar()) {
                  <th class="px-4 py-3 text-right">Acción</th>
                }
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              @for (piso of pisos(); track piso.id) {
                <tr class="hover:bg-slate-50">
                  <td class="px-4 py-3 font-mono text-xs">{{ piso.orden }}</td>
                  <td class="px-4 py-3 font-bold text-slate-900">{{ piso.numero_nivel }}</td>
                  <td class="px-4 py-3">{{ piso.edificio_nombre }}</td>
                  <td class="px-4 py-3 text-slate-500">{{ piso.descripcion || '—' }}</td>
                  @if (auth.puedeEditar()) {
                    <td class="px-4 py-3 text-right">
                      <button
                        (click)="abrirModalPiso(piso)"
                        class="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Editar
                      </button>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- TAB 3: FICHA DEL EDIFICIO Y TIPOS DE PROPIEDAD -->
      @if (tabActiva() === 'EDIFICIO') {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h3 class="text-base font-bold text-slate-900">Datos Principales del Edificio</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Nombre del Edificio</label>
                <input
                  type="text"
                  [ngModel]="formEdificio().nombre"
                  (ngModelChange)="patchEdificio('nombre', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">RIF</label>
                <input
                  type="text"
                  [ngModel]="formEdificio().rif"
                  (ngModelChange)="patchEdificio('rif', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Representante Legal</label>
              <select
                [ngModel]="formEdificio().representante_legal"
                (ngModelChange)="patchEdificio('representante_legal', $event)"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option [ngValue]="null">Seleccione contacto...</option>
                @for (c of contactos(); track c.id) {
                  <option [ngValue]="c.id">{{ c.nombre_completo }} ({{ c.documento_completo }})</option>
                }
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Dirección</label>
              <textarea
                rows="2"
                [ngModel]="formEdificio().direccion"
                (ngModelChange)="patchEdificio('direccion', $event)"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              ></textarea>
            </div>
            @if (auth.puedeEditar()) {
              <div class="flex justify-end">
                <button
                  (click)="guardarEdificio()"
                  class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Guardar Datos del Edificio
                </button>
              </div>
            }
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h3 class="text-base font-bold text-slate-900">Tipos de Propiedad</h3>
            <ul class="divide-y divide-slate-200 text-sm">
              @for (tp of tiposPropiedad(); track tp.id) {
                <li class="py-2">
                  <div class="font-semibold text-slate-800">{{ tp.nombre }}</div>
                  <div class="text-xs text-slate-500">{{ tp.descripcion }}</div>
                </li>
              }
            </ul>
            @if (auth.puedeEditar()) {
              <div class="border-t border-slate-200 pt-3 space-y-2">
                <input
                  type="text"
                  [ngModel]="nuevoTipoNombre()"
                  (ngModelChange)="nuevoTipoNombre.set($event)"
                  placeholder="Nuevo tipo (ej. Depósito)..."
                  class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <button
                  (click)="crearTipoPropiedad()"
                  [disabled]="!nuevoTipoNombre().trim()"
                  class="w-full rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  + Agregar Tipo
                </button>
              </div>
            }
          </div>
        </div>
      }

      <!-- Modal Propiedad -->
      @if (modalPropiedadAbierto()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div class="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 class="text-lg font-bold text-slate-900">
                {{ propiedadEditandoId() ? 'Editar Propiedad' : 'Nueva Propiedad' }}
              </h3>
              <button (click)="modalPropiedadAbierto.set(false)" class="text-slate-400 text-2xl">&times;</button>
            </div>
            <div class="p-6 space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Código Local</label>
                  <input
                    type="text"
                    [ngModel]="formPropiedad().codigo_identificador"
                    (ngModelChange)="patchPropiedad('codigo_identificador', $event)"
                    placeholder="Ej: L-01"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Área (m²)</label>
                  <input
                    type="number"
                    step="0.01"
                    [ngModel]="formPropiedad().area_m2"
                    (ngModelChange)="patchPropiedad('area_m2', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Piso / Nivel</label>
                  <select
                    [ngModel]="formPropiedad().piso"
                    (ngModelChange)="patchPropiedad('piso', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    @for (p of pisos(); track p.id) {
                      <option [ngValue]="p.id">{{ p.numero_nivel }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Tipo</label>
                  <select
                    [ngModel]="formPropiedad().tipo"
                    (ngModelChange)="patchPropiedad('tipo', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    @for (t of tiposPropiedad(); track t.id) {
                      <option [ngValue]="t.id">{{ t.nombre }}</option>
                    }
                  </select>
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Estado</label>
                <select
                  [ngModel]="formPropiedad().estado"
                  (ngModelChange)="patchPropiedad('estado', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="DISPONIBLE">Disponible</option>
                  <option value="ALQUILADO">Alquilado</option>
                  <option value="MANTENIMIENTO">En Mantenimiento</option>
                  <option value="INACTIVO">Inactivo</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Observaciones</label>
                <textarea
                  rows="2"
                  [ngModel]="formPropiedad().observaciones"
                  (ngModelChange)="patchPropiedad('observaciones', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                ></textarea>
              </div>
            </div>
            <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button (click)="modalPropiedadAbierto.set(false)" class="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Cancelar
              </button>
              <button
                (click)="guardarPropiedad()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Modal Piso -->
      @if (modalPisoAbierto()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div class="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 class="text-lg font-bold text-slate-900">{{ pisoEditandoId() ? 'Editar Piso' : 'Nuevo Piso' }}</h3>
              <button (click)="modalPisoAbierto.set(false)" class="text-slate-400 text-2xl">&times;</button>
            </div>
            <div class="p-6 space-y-4">
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Nivel (Ej: PB, Piso 1, Mezzanina)</label>
                <input
                  type="text"
                  [ngModel]="formPiso().numero_nivel"
                  (ngModelChange)="patchPiso('numero_nivel', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Orden Numérico</label>
                <input
                  type="number"
                  [ngModel]="formPiso().orden"
                  (ngModelChange)="patchPiso('orden', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Descripción</label>
                <input
                  type="text"
                  [ngModel]="formPiso().descripcion"
                  (ngModelChange)="patchPiso('descripcion', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button (click)="modalPisoAbierto.set(false)" class="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Cancelar
              </button>
              <button
                (click)="guardarPiso()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      }

      @if (csvModalConfig(); as cfg) {
        <app-csv-import-modal
          [titulo]="cfg.titulo"
          [endpoint]="cfg.endpoint"
          (cerrar)="csvModalConfig.set(null)"
          (importado)="cargarTodo()"
        />
      }
    </div>
  `,
})
export class InmueblesComponent implements OnInit {
  private readonly maestrosService = inject(MaestrosService);
  readonly auth = inject(AuthService);

  readonly tabActiva = signal<'PROPIEDADES' | 'PISOS' | 'EDIFICIO'>('PROPIEDADES');
  readonly edificios = signal<Edificio[]>([]);
  readonly pisos = signal<Piso[]>([]);
  readonly tiposPropiedad = signal<TipoPropiedad[]>([]);
  readonly propiedades = signal<Propiedad[]>([]);
  readonly contactos = signal<Contacto[]>([]);

  readonly filtroCodigo = signal('');
  readonly filtroPiso = signal('');
  readonly filtroTipo = signal('');
  readonly filtroEstado = signal('');

  readonly formEdificio = signal<Partial<Edificio>>({});
  readonly nuevoTipoNombre = signal('');

  readonly modalPropiedadAbierto = signal(false);
  readonly propiedadEditandoId = signal<number | null>(null);
  readonly formPropiedad = signal<Partial<Propiedad>>({});

  readonly modalPisoAbierto = signal(false);
  readonly pisoEditandoId = signal<number | null>(null);
  readonly formPiso = signal<Partial<Piso>>({});

  readonly csvModalConfig = signal<{ titulo: string; endpoint: string } | null>(null);

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    this.maestrosService.listar<Edificio>('inmuebles/edificios', { page_size: 20 }).subscribe((res) => {
      this.edificios.set(res.results);
      if (res.results[0]) {
        this.formEdificio.set({ ...res.results[0] });
      }
    });
    this.maestrosService.listar<Piso>('inmuebles/pisos', { page_size: 100 }).subscribe((res) => this.pisos.set(res.results));
    this.maestrosService.listar<TipoPropiedad>('inmuebles/tipos-propiedad', { page_size: 50 }).subscribe((res) => this.tiposPropiedad.set(res.results));
    this.maestrosService.listar<Contacto>('terceros/contactos', { page_size: 500, activo: 'true' }).subscribe((res) => this.contactos.set(res.results));
    this.cargarPropiedades();
  }

  cargarPropiedades(): void {
    this.maestrosService
      .listar<Propiedad>('inmuebles/propiedades', {
        search: this.filtroCodigo(),
        piso: this.filtroPiso(),
        tipo: this.filtroTipo(),
        estado: this.filtroEstado(),
        page_size: 300,
      })
      .subscribe((res) => this.propiedades.set(res.results));
  }

  patchEdificio<K extends keyof Edificio>(campo: K, valor: Edificio[K]): void {
    this.formEdificio.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardarEdificio(): void {
    const ed = this.formEdificio();
    const peticion$ = ed.id
      ? this.maestrosService.actualizar<Edificio>('inmuebles/edificios', ed.id, ed)
      : this.maestrosService.crear<Edificio>('inmuebles/edificios', ed);
    peticion$.subscribe(() => this.cargarTodo());
  }

  crearTipoPropiedad(): void {
    const nombre = this.nuevoTipoNombre().trim();
    if (!nombre) return;
    this.maestrosService.crear<TipoPropiedad>('inmuebles/tipos-propiedad', { nombre }).subscribe(() => {
      this.nuevoTipoNombre.set('');
      this.cargarTodo();
    });
  }

  abrirModalPropiedad(prop?: Propiedad): void {
    if (prop) {
      this.propiedadEditandoId.set(prop.id);
      this.formPropiedad.set({ ...prop });
    } else {
      this.propiedadEditandoId.set(null);
      this.formPropiedad.set({
        edificio: this.edificios()[0]?.id,
        piso: this.pisos()[0]?.id,
        tipo: this.tiposPropiedad()[0]?.id,
        codigo_identificador: '',
        area_m2: 0,
        estado: 'DISPONIBLE' as EstadoPropiedad,
        observaciones: '',
      });
    }
    this.modalPropiedadAbierto.set(true);
  }

  patchPropiedad<K extends keyof Propiedad>(campo: K, valor: Propiedad[K]): void {
    this.formPropiedad.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardarPropiedad(): void {
    const id = this.propiedadEditandoId();
    const payload = this.formPropiedad();
    const peticion$ = id
      ? this.maestrosService.actualizar<Propiedad>('inmuebles/propiedades', id, payload)
      : this.maestrosService.crear<Propiedad>('inmuebles/propiedades', payload);

    peticion$.subscribe(() => {
      this.modalPropiedadAbierto.set(false);
      this.cargarPropiedades();
    });
  }

  abrirModalPiso(piso?: Piso): void {
    if (piso) {
      this.pisoEditandoId.set(piso.id);
      this.formPiso.set({ ...piso });
    } else {
      this.pisoEditandoId.set(null);
      this.formPiso.set({
        edificio: this.edificios()[0]?.id,
        numero_nivel: '',
        orden: this.pisos().length,
        descripcion: '',
      });
    }
    this.modalPisoAbierto.set(true);
  }

  patchPiso<K extends keyof Piso>(campo: K, valor: Piso[K]): void {
    this.formPiso.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardarPiso(): void {
    const id = this.pisoEditandoId();
    const payload = this.formPiso();
    const peticion$ = id
      ? this.maestrosService.actualizar<Piso>('inmuebles/pisos', id, payload)
      : this.maestrosService.crear<Piso>('inmuebles/pisos', payload);

    peticion$.subscribe(() => {
      this.modalPisoAbierto.set(false);
      this.cargarTodo();
    });
  }
}