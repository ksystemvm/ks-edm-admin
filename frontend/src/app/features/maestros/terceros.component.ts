import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaestrosService } from '../../core/services/maestros.service';
import { AuthService } from '../../core/services/auth.service';
import { CsvImportModalComponent } from '../../shared/components/csv-import-modal.component';
import {
  Beneficiario,
  CategoriaBeneficiario,
  Cliente,
  Contacto,
} from '../../core/models/api.models';

@Component({
  selector: 'app-terceros',
  standalone: true,
  imports: [CommonModule, FormsModule, CsvImportModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Cabecera -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Directorio de Terceros</h1>
          <p class="text-sm text-slate-500">
            Inquilinos (Clientes), Representantes Legales (Contactos) y Proveedores / Beneficiarios
          </p>
        </div>

        @if (auth.puedeEditar()) {
          <div class="flex flex-wrap gap-2.5">
            @if (tabActiva() === 'CLIENTES') {
              <button
                (click)="csvModalConfig.set({ titulo: 'Clientes / Inquilinos', endpoint: 'terceros/clientes' })"
                class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Importar Clientes CSV
              </button>
              <button
                (click)="abrirModalCliente()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                + Nuevo Cliente
              </button>
            } @else if (tabActiva() === 'CONTACTOS') {
              <button
                (click)="csvModalConfig.set({ titulo: 'Contactos', endpoint: 'terceros/contactos' })"
                class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Importar Contactos CSV
              </button>
              <button
                (click)="abrirModalContacto()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                + Nuevo Contacto
              </button>
            } @else {
              <button
                (click)="csvModalConfig.set({ titulo: 'Beneficiarios', endpoint: 'terceros/beneficiarios' })"
                class="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Importar Beneficiarios CSV
              </button>
              <button
                (click)="abrirModalBeneficiario()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                + Nuevo Beneficiario
              </button>
            }
          </div>
        }
      </div>

      <!-- Pestañas -->
      <div class="flex gap-2 border-b border-slate-200">
        <button
          (click)="tabActiva.set('CLIENTES')"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [ngClass]="tabActiva() === 'CLIENTES' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'"
        >
          Clientes / Inquilinos ({{ clientes().length }})
        </button>
        <button
          (click)="tabActiva.set('CONTACTOS')"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [ngClass]="tabActiva() === 'CONTACTOS' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'"
        >
          Contactos / Representantes ({{ contactos().length }})
        </button>
        <button
          (click)="tabActiva.set('BENEFICIARIOS')"
          class="border-b-2 px-4 py-2.5 text-sm font-semibold transition"
          [ngClass]="tabActiva() === 'BENEFICIARIOS' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'"
        >
          Beneficiarios y Proveedores ({{ beneficiarios().length }})
        </button>
      </div>

      <!-- Buscador Común -->
      <div class="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <input
          type="text"
          [ngModel]="filtroBusqueda()"
          (ngModelChange)="filtroBusqueda.set($event)"
          (keyup.enter)="cargarTodo()"
          placeholder="Buscar por RIF, cédula, nombre o razón social..."
          class="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        />
        <button
          (click)="cargarTodo()"
          class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Buscar
        </button>
      </div>

      <!-- TAB CLIENTES -->
      @if (tabActiva() === 'CLIENTES') {
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th class="px-4 py-3">RIF / Cédula</th>
                  <th class="px-4 py-3">Razón Social</th>
                  <th class="px-4 py-3">Contacto Principal</th>
                  <th class="px-4 py-3">Teléfono / Email</th>
                  <th class="px-4 py-3 text-center">Estado</th>
                  @if (auth.puedeEditar()) {
                    <th class="px-4 py-3 text-right">Acción</th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                @for (cli of clientes(); track cli.id) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3 font-semibold text-slate-900">{{ cli.rif_cedula }}</td>
                    <td class="px-4 py-3">
                      <div class="font-medium text-slate-900">{{ cli.razon_social }}</div>
                      <div class="text-[11px] text-slate-400">{{ cli.tipo_persona }}</div>
                    </td>
                    <td class="px-4 py-3 text-xs">
                      <div class="font-medium">{{ cli.contacto_nombre }}</div>
                      <div class="text-slate-400">{{ cli.contacto_documento }}</div>
                    </td>
                    <td class="px-4 py-3 text-xs">
                      <div>{{ cli.telefono_empresa || '—' }}</div>
                      <div class="text-slate-500">{{ cli.email_facturacion || '—' }}</div>
                    </td>
                    <td class="px-4 py-3 text-center">
                      <span
                        class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        [ngClass]="cli.activo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'"
                      >
                        {{ cli.activo ? 'Activo' : 'Inactivo' }}
                      </span>
                    </td>
                    @if (auth.puedeEditar()) {
                      <td class="px-4 py-3 text-right">
                        <button
                          (click)="abrirModalCliente(cli)"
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
        </div>
      }

      <!-- TAB CONTACTOS -->
      @if (tabActiva() === 'CONTACTOS') {
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th class="px-4 py-3">Documento</th>
                  <th class="px-4 py-3">Nombres y Apellidos</th>
                  <th class="px-4 py-3">Teléfono</th>
                  <th class="px-4 py-3">Email</th>
                  @if (auth.puedeEditar()) {
                    <th class="px-4 py-3 text-right">Acción</th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                @for (c of contactos(); track c.id) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3 font-semibold">{{ c.documento_completo }}</td>
                    <td class="px-4 py-3 font-medium text-slate-900">{{ c.nombre_completo }}</td>
                    <td class="px-4 py-3">{{ c.telefono || '—' }}</td>
                    <td class="px-4 py-3 text-slate-500">{{ c.email || '—' }}</td>
                    @if (auth.puedeEditar()) {
                      <td class="px-4 py-3 text-right">
                        <button
                          (click)="abrirModalContacto(c)"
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
        </div>
      }

      <!-- TAB BENEFICIARIOS -->
      @if (tabActiva() === 'BENEFICIARIOS') {
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th class="px-4 py-3">Categoría</th>
                  <th class="px-4 py-3">RIF / Cédula</th>
                  <th class="px-4 py-3">Nombre / Razón Social</th>
                  <th class="px-4 py-3">Datos Bancarios / Pago</th>
                  @if (auth.puedeEditar()) {
                    <th class="px-4 py-3 text-right">Acción</th>
                  }
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                @for (b of beneficiarios(); track b.id) {
                  <tr class="hover:bg-slate-50">
                    <td class="px-4 py-3">
                      <span class="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        {{ b.categoria_nombre }}
                      </span>
                    </td>
                    <td class="px-4 py-3 font-semibold">{{ b.rif_cedula }}</td>
                    <td class="px-4 py-3 font-medium text-slate-900">{{ b.nombre_razon_social }}</td>
                    <td class="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">{{ b.datos_bancarios || '—' }}</td>
                    @if (auth.puedeEditar()) {
                      <td class="px-4 py-3 text-right">
                        <button
                          (click)="abrirModalBeneficiario(b)"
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
        </div>
      }

      <!-- Modal Cliente -->
      @if (modalClienteAbierto()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div class="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 class="text-lg font-bold text-slate-900">{{ editandoId() ? 'Editar Cliente' : 'Nuevo Cliente' }}</h3>
              <button (click)="modalClienteAbierto.set(false)" class="text-slate-400 text-2xl">&times;</button>
            </div>
            <div class="p-6 space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Tipo Persona</label>
                  <select
                    [ngModel]="formCliente().tipo_persona"
                    (ngModelChange)="patchCliente('tipo_persona', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="JURIDICA">Persona Jurídica</option>
                    <option value="NATURAL">Persona Natural</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">RIF / Cédula</label>
                  <input
                    type="text"
                    [ngModel]="formCliente().rif_cedula"
                    (ngModelChange)="patchCliente('rif_cedula', $event)"
                    placeholder="Ej: J-40123456-0"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Razón Social / Nombre</label>
                <input
                  type="text"
                  [ngModel]="formCliente().razon_social"
                  (ngModelChange)="patchCliente('razon_social', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Contacto Principal / Representante</label>
                <select
                  [ngModel]="formCliente().contacto_principal"
                  (ngModelChange)="patchCliente('contacto_principal', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option [ngValue]="undefined">Seleccione contacto...</option>
                  @for (c of contactos(); track c.id) {
                    <option [ngValue]="c.id">{{ c.nombre_completo }} ({{ c.documento_completo }})</option>
                  }
                </select>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Teléfono Empresa</label>
                  <input
                    type="text"
                    [ngModel]="formCliente().telefono_empresa"
                    (ngModelChange)="patchCliente('telefono_empresa', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Email Facturación</label>
                  <input
                    type="email"
                    [ngModel]="formCliente().email_facturacion"
                    (ngModelChange)="patchCliente('email_facturacion', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Dirección Fiscal</label>
                <textarea
                  rows="2"
                  [ngModel]="formCliente().direccion_fiscal"
                  (ngModelChange)="patchCliente('direccion_fiscal', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                ></textarea>
              </div>
            </div>
            <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button (click)="modalClienteAbierto.set(false)" class="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Cancelar
              </button>
              <button
                (click)="guardarCliente()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Guardar Cliente
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Modal Contacto -->
      @if (modalContactoAbierto()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div class="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 class="text-lg font-bold text-slate-900">{{ editandoId() ? 'Editar Contacto' : 'Nuevo Contacto' }}</h3>
              <button (click)="modalContactoAbierto.set(false)" class="text-slate-400 text-2xl">&times;</button>
            </div>
            <div class="p-6 space-y-4">
              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Tipo</label>
                  <select
                    [ngModel]="formContacto().tipo_documento"
                    (ngModelChange)="patchContacto('tipo_documento', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="V">V</option>
                    <option value="E">E</option>
                    <option value="P">P</option>
                  </select>
                </div>
                <div class="col-span-2">
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Número Documento</label>
                  <input
                    type="text"
                    [ngModel]="formContacto().numero_documento"
                    (ngModelChange)="patchContacto('numero_documento', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Nombres</label>
                  <input
                    type="text"
                    [ngModel]="formContacto().nombres"
                    (ngModelChange)="patchContacto('nombres', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Apellidos</label>
                  <input
                    type="text"
                    [ngModel]="formContacto().apellidos"
                    (ngModelChange)="patchContacto('apellidos', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Teléfono</label>
                  <input
                    type="text"
                    [ngModel]="formContacto().telefono"
                    (ngModelChange)="patchContacto('telefono', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Email</label>
                  <input
                    type="email"
                    [ngModel]="formContacto().email"
                    (ngModelChange)="patchContacto('email', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
            <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button (click)="modalContactoAbierto.set(false)" class="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Cancelar
              </button>
              <button
                (click)="guardarContacto()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Guardar Contacto
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Modal Beneficiario -->
      @if (modalBeneficiarioAbierto()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div class="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 class="text-lg font-bold text-slate-900">
                {{ editandoId() ? 'Editar Beneficiario' : 'Nuevo Beneficiario' }}
              </h3>
              <button (click)="modalBeneficiarioAbierto.set(false)" class="text-slate-400 text-2xl">&times;</button>
            </div>
            <div class="p-6 space-y-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Categoría</label>
                  <select
                    [ngModel]="formBeneficiario().categoria"
                    (ngModelChange)="patchBeneficiario('categoria', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    @for (cat of categorias(); track cat.id) {
                      <option [ngValue]="cat.id">{{ cat.nombre }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">RIF / Cédula</label>
                  <input
                    type="text"
                    [ngModel]="formBeneficiario().rif_cedula"
                    (ngModelChange)="patchBeneficiario('rif_cedula', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Nombre o Razón Social</label>
                <input
                  type="text"
                  [ngModel]="formBeneficiario().nombre_razon_social"
                  (ngModelChange)="patchBeneficiario('nombre_razon_social', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Datos Bancarios (Cuenta, Pago Móvil, Zelle, Wallet)
                </label>
                <textarea
                  rows="3"
                  [ngModel]="formBeneficiario().datos_bancarios"
                  (ngModelChange)="patchBeneficiario('datos_bancarios', $event)"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                ></textarea>
              </div>
            </div>
            <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button (click)="modalBeneficiarioAbierto.set(false)" class="rounded-lg border border-slate-300 px-4 py-2 text-sm">
                Cancelar
              </button>
              <button
                (click)="guardarBeneficiario()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Guardar Beneficiario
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
export class TercerosComponent implements OnInit {
  private readonly maestrosService = inject(MaestrosService);
  readonly auth = inject(AuthService);

  readonly tabActiva = signal<'CLIENTES' | 'CONTACTOS' | 'BENEFICIARIOS'>('CLIENTES');
  readonly filtroBusqueda = signal('');

  readonly clientes = signal<Cliente[]>([]);
  readonly contactos = signal<Contacto[]>([]);
  readonly beneficiarios = signal<Beneficiario[]>([]);
  readonly categorias = signal<CategoriaBeneficiario[]>([]);

  readonly editandoId = signal<number | null>(null);
  readonly modalClienteAbierto = signal(false);
  readonly modalContactoAbierto = signal(false);
  readonly modalBeneficiarioAbierto = signal(false);

  readonly formCliente = signal<Partial<Cliente>>({});
  readonly formContacto = signal<Partial<Contacto>>({});
  readonly formBeneficiario = signal<Partial<Beneficiario>>({});

  readonly csvModalConfig = signal<{ titulo: string; endpoint: string } | null>(null);

  ngOnInit(): void {
    this.cargarTodo();
  }

  cargarTodo(): void {
    const search = this.filtroBusqueda();
    this.maestrosService.listar<Cliente>('terceros/clientes', { search, page_size: 300 }).subscribe((res) => this.clientes.set(res.results));
    this.maestrosService.listar<Contacto>('terceros/contactos', { search, page_size: 300 }).subscribe((res) => this.contactos.set(res.results));
    this.maestrosService.listar<Beneficiario>('terceros/beneficiarios', { search, page_size: 300 }).subscribe((res) => this.beneficiarios.set(res.results));
    this.maestrosService.listar<CategoriaBeneficiario>('terceros/categorias-beneficiarios', { page_size: 50 }).subscribe((res) => this.categorias.set(res.results));
  }

  abrirModalCliente(cli?: Cliente): void {
    this.editandoId.set(cli?.id ?? null);
    this.formCliente.set(
      cli
        ? { ...cli }
        : { tipo_persona: 'JURIDICA', rif_cedula: '', razon_social: '', telefono_empresa: '', email_facturacion: '', direccion_fiscal: '', activo: true }
    );
    this.modalClienteAbierto.set(true);
  }

  patchCliente<K extends keyof Cliente>(campo: K, valor: Cliente[K]): void {
    this.formCliente.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardarCliente(): void {
    const id = this.editandoId();
    const peticion$ = id
      ? this.maestrosService.actualizar<Cliente>('terceros/clientes', id, this.formCliente())
      : this.maestrosService.crear<Cliente>('terceros/clientes', this.formCliente());
    peticion$.subscribe(() => {
      this.modalClienteAbierto.set(false);
      this.cargarTodo();
    });
  }

  abrirModalContacto(c?: Contacto): void {
    this.editandoId.set(c?.id ?? null);
    this.formContacto.set(
      c ? { ...c } : { tipo_documento: 'V', numero_documento: '', nombres: '', apellidos: '', telefono: '', email: '', activo: true }
    );
    this.modalContactoAbierto.set(true);
  }

  patchContacto<K extends keyof Contacto>(campo: K, valor: Contacto[K]): void {
    this.formContacto.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardarContacto(): void {
    const id = this.editandoId();
    const peticion$ = id
      ? this.maestrosService.actualizar<Contacto>('terceros/contactos', id, this.formContacto())
      : this.maestrosService.crear<Contacto>('terceros/contactos', this.formContacto());
    peticion$.subscribe(() => {
      this.modalContactoAbierto.set(false);
      this.cargarTodo();
    });
  }

  abrirModalBeneficiario(b?: Beneficiario): void {
    this.editandoId.set(b?.id ?? null);
    this.formBeneficiario.set(
      b
        ? { ...b }
        : { categoria: this.categorias()[0]?.id, rif_cedula: '', nombre_razon_social: '', datos_bancarios: '', activo: true }
    );
    this.modalBeneficiarioAbierto.set(true);
  }

  patchBeneficiario<K extends keyof Beneficiario>(campo: K, valor: Beneficiario[K]): void {
    this.formBeneficiario.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardarBeneficiario(): void {
    const id = this.editandoId();
    const peticion$ = id
      ? this.maestrosService.actualizar<Beneficiario>('terceros/beneficiarios', id, this.formBeneficiario())
      : this.maestrosService.crear<Beneficiario>('terceros/beneficiarios', this.formBeneficiario());
    peticion$.subscribe(() => {
      this.modalBeneficiarioAbierto.set(false);
      this.cargarTodo();
    });
  }
}