import { ChangeDetectionStrategy, Component, OnInit, computed, inject, resolveForwardRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaestrosService } from '../../core/services/maestros.service';
import { AuthService } from '../../core/services/auth.service';
import { RolUsuario, Usuario } from '../../core/models/core.models';

interface UsuarioFormState {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: RolUsuario;
  phone: string;
  is_active: boolean;
  password: string;
}

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <!-- Cabecera -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Usuarios y Control de Roles</h1>
          <p class="text-sm text-slate-500">
            Administración de cuentas y permisos (Administrador, Operador y Solo Lectura)
          </p>
        </div>

        <button
          (click)="abrirModal()"
          class="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
        >
          + Nuevo Usuario
        </button>
      </div>

      <!-- Resumen de Permisos por Rol -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div class="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
          <div class="font-bold text-indigo-900">ADMIN (Administrador)</div>
          <p class="mt-1 text-indigo-800">
            Control total: gestión de usuarios, gastos a beneficiarios, exoneración/prórroga de moras y anulación de movimientos.
          </p>
        </div>
        <div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div class="font-bold text-emerald-900">OPERADOR (Gestión Diaria)</div>
          <p class="mt-1 text-emerald-800">
            Registro de pagos de inquilinos, emisión de cargos, importación CSV y edición de contratos, locales y clientes.
          </p>
        </div>
        <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div class="font-bold text-slate-800">LECTURA (Consulta)</div>
          <p class="mt-1 text-slate-600">
            Visualización de indicadores, estados de cuenta, contratos y catálogos sin permisos de creación ni modificación.
          </p>
        </div>
      </div>

      <!-- Filtros -->
      <div class="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <input
          type="text"
          [ngModel]="filtroBusqueda()"
          (ngModelChange)="filtroBusqueda.set($event)"
          (keyup.enter)="cargarUsuarios()"
          placeholder="Buscar por usuario, nombre o correo..."
          class="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        />
        <select
          [ngModel]="filtroRol()"
          (ngModelChange)="filtroRol.set($event); cargarUsuarios()"
          class="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
        >
          <option value="">Todos los roles</option>
          <option value="ADMIN">Administrador</option>
          <option value="OPERADOR">Operador</option>
          <option value="LECTURA">Solo Lectura</option>
        </select>
        <button
          (click)="cargarUsuarios()"
          class="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
        >
          Filtrar
        </button>
      </div>

      <!-- Tabla de Usuarios -->
      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-4 py-3">Usuario</th>
                <th class="px-4 py-3">Nombre Completo</th>
                <th class="px-4 py-3">Contacto</th>
                <th class="px-4 py-3 text-center">Rol</th>
                <th class="px-4 py-3 text-center">Estado</th>
                <th class="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              @for (u of usuarios(); track u.id) {
                <tr class="hover:bg-slate-50" [class.opacity-60]="!u.is_active">
                  <td class="px-4 py-3 font-bold text-slate-900">
                    {{ u.username }}
                    @if (u.id === auth.currentUser()?.id) {
                      <span class="ml-1.5 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        Tú
                      </span>
                    }
                  </td>
                  <td class="px-4 py-3">{{ u.first_name }} {{ u.last_name }}</td>
                  <td class="px-4 py-3 text-xs">
                    <div>{{ u.email || '—' }}</div>
                    <div class="text-slate-400">{{ u.phone || '—' }}</div>
                  </td>
                  <td class="px-4 py-3 text-center">
                    <span
                      class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      [ngClass]="{
                        'bg-indigo-100 text-indigo-800': u.role === 'ADMIN',
                        'bg-emerald-100 text-emerald-800': u.role === 'OPERADOR',
                        'bg-slate-200 text-slate-700': u.role === 'LECTURA'
                      }"
                    >
                      {{ u.role_display || u.role }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-center">
                    <span
                      class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      [ngClass]="u.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'"
                    >
                      {{ u.is_active ? 'Activo' : 'Suspendido' }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
                    <button
                      (click)="abrirModal(u)"
                      class="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Editar
                    </button>
                    @if (u.id !== auth.currentUser()?.id) {
                      <button
                        (click)="toggleEstado(u)"
                        class="rounded border px-2.5 py-1 text-xs font-semibold"
                        [ngClass]="
                          u.is_active
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        "
                      >
                        {{ u.is_active ? 'Suspender' : 'Activar' }}
                      </button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="px-6 py-8 text-center text-slate-400">
                    No se encontraron usuarios registrados.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Crear / Editar Usuario -->
      @if (modalAbierto()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div class="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div class="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
              <h3 class="text-lg font-bold text-slate-900">
                {{ editandoId() ? 'Editar Usuario' : 'Nuevo Usuario del Sistema' }}
              </h3>
              <button (click)="modalAbierto.set(false)" class="text-slate-400 hover:text-slate-600 text-2xl">
                &times;
              </button>
            </div>

            <div class="p-6 space-y-4">
              @if (errorMsg()) {
                <div class="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {{ errorMsg() }}
                </div>
              }

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Usuario (Login)</label>
                  <input
                    type="text"
                    [ngModel]="form().username"
                    (ngModelChange)="patchForm('username', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Rol Asignado</label>
                  <select
                    [ngModel]="form().role"
                    (ngModelChange)="patchForm('role', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="ADMIN">Administrador (ADMIN)</option>
                    <option value="OPERADOR">Operador (OPERADOR)</option>
                    <option value="LECTURA">Solo Lectura (LECTURA)</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Nombres</label>
                  <input
                    type="text"
                    [ngModel]="form().first_name"
                    (ngModelChange)="patchForm('first_name', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Apellidos</label>
                  <input
                    type="text"
                    [ngModel]="form().last_name"
                    (ngModelChange)="patchForm('last_name', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    [ngModel]="form().email"
                    (ngModelChange)="patchForm('email', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">Teléfono</label>
                  <input
                    type="text"
                    [ngModel]="form().phone"
                    (ngModelChange)="patchForm('phone', $event)"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  {{ editandoId() ? 'Nueva Contraseña (dejar vacío para mantener la actual)' : 'Contraseña Inicial' }}
                </label>
                <input
                  type="password"
                  [ngModel]="form().password"
                  (ngModelChange)="patchForm('password', $event)"
                  placeholder="Mínimo 8 caracteres"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label class="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  [ngModel]="form().is_active"
                  (ngModelChange)="patchForm('is_active', $event)"
                  class="rounded border-slate-300 text-indigo-600"
                />
                Cuenta activa (habilitada para iniciar sesión)
              </label>
            </div>

            <div class="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                (click)="modalAbierto.set(false)"
                class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                [disabled]="!formularioValido() || guardando()"
                (click)="guardar()"
                class="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {{ guardando() ? 'Guardando...' : 'Guardar Usuario' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class UsuariosComponent implements OnInit {
  private readonly maestrosService = inject(MaestrosService);
  readonly auth = inject(AuthService);

  readonly usuarios = signal<Usuario[]>([]);
  readonly filtroBusqueda = signal('');
  readonly filtroRol = signal('');

  readonly modalAbierto = signal(false);
  readonly editandoId = signal<number | null>(null);
  readonly guardando = signal(false);
  readonly errorMsg = signal('');

  readonly form = signal<UsuarioFormState>({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    role: 'OPERADOR',
    phone: '',
    is_active: true,
    password: '',
  });

  readonly formularioValido = computed(() => {
    const f = this.form();
    if (!f.username.trim()) return false;
    if (!this.editandoId() && f.password.trim().length < 6) return false;
    return true;
  });

  ngOnInit(): void {
    this.cargarUsuarios();
  }

  cargarUsuarios(): void {
    this.maestrosService
      .listar<Usuario>('core/usuarios', {
        search: this.filtroBusqueda(),
        resolveForwardRef: this.filtroRol(),
        page_size: 200,
      })
      .subscribe((res) => this.usuarios.set(res.results));
  }

  abrirModal(u?: Usuario): void {
    this.errorMsg.set('');
    if (u) {
      this.editandoId.set(u.id);
      this.form.set({
        username: u.username,
        email: u.email,
        first_name: u.first_name,
        last_name: u.last_name,
        role: u.role,
        phone: u.phone,
        is_active: u.is_active,
        password: '',
      });
    } else {
      this.editandoId.set(null);
      this.form.set({
        username: '',
        email: '',
        first_name: '',
        last_name: '',
        role: 'OPERADOR',
        phone: '',
        is_active: true,
        password: '',
      });
    }
    this.modalAbierto.set(true);
  }

  patchForm<K extends keyof UsuarioFormState>(campo: K, valor: UsuarioFormState[K]): void {
    this.form.update((prev) => ({ ...prev, [campo]: valor }));
  }

  guardar(): void {
    if (!this.formularioValido()) return;
    this.guardando.set(true);
    this.errorMsg.set('');

    const id = this.editandoId();
    const datos = { ...this.form() };
    const payload: Record<string, unknown> = {
      username: datos.username.trim(),
      email: datos.email.trim(),
      first_name: datos.first_name.trim(),
      last_name: datos.last_name.trim(),
      role: datos.role,
      phone: datos.phone.trim(),
      is_active: datos.is_active,
    };
    if (datos.password.trim()) {
      payload['password'] = datos.password.trim();
    }

    const peticion$ = id
      ? this.maestrosService.actualizar<Usuario>('core/usuarios', id, payload)
      : this.maestrosService.crear<Usuario>('core/usuarios', payload);

    peticion$.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.cargarUsuarios();
      },
      error: (err) => {
        this.guardando.set(false);
        this.errorMsg.set(err.error?.detail || JSON.stringify(err.error) || 'Error al guardar el usuario.');
      },
    });
  }

  toggleEstado(u: Usuario): void {
    this.maestrosService
      .actualizar<Usuario>('core/usuarios', u.id, { is_active: !u.is_active })
      .subscribe(() => this.cargarUsuarios());
  }
}