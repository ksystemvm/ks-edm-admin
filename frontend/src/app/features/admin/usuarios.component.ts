import { ChangeDetectionStrategy, Component, OnInit, computed, inject, resolveForwardRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaestrosService } from '../../core/services/maestros.service';
import { AuthService } from '../../core/services/auth.service';
import { RolUsuario, Usuario } from '../../core/models/core.models';

import { FeatureListViewLayoutComponent } from '../../layout/feature-list-view-layout/feature-list-view-layout.component';
import { SearchService } from '../../core/services/search.service';

import { 
  FilterGroup,
  FeatureAddButtonType,
  QueryRequestType,
} from '../../shared/components/components.interface';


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
  imports: [CommonModule, FeatureListViewLayoutComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './usuarios.component.html',
})
export class UsuariosComponent implements OnInit {
  private readonly maestrosService = inject(MaestrosService);
  private readonly search = inject(SearchService);
  private usuariosService = inject(UsuariosService);

  readonly auth = inject(AuthService);

  readonly usuarios = signal<Usuario[]>([]);
  // readonly filtroBusqueda = signal('');
  // readonly filtroRol = signal('');

  readonly modalAbierto = signal(false);
  readonly editandoId = signal<number | null>(null);
  readonly guardando = signal(false);
  readonly errorMsg = signal('');

  public addButton = signal<FeatureAddButtonType>({
    label: "Nuevo Usuario",
    icon: 'heroPlus',
    action: this.abrirModal
  })

  public queryRequest = signal<QueryRequestType>({});

  public filters = signal<FilterGroup[]>([
    {
      id: 'role',
      title: 'Permisos de Usuarios',
      type: "radio",
      options: [
        {
          id: 'allUsers',
          label: 'Todos los Usuarios',
          value: '',
        },
        {
          id: 'admin',
          label: 'Administradores',
          value: 'ADMIN',
        },
        {
          id: 'operator',
          label: 'Operadores',
          value: 'OPERADOR',
        },
        {
          id: 'lectura',
          label: 'Consultor',
          value: 'LECTURA',
        }
      ]
    }
  ])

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
    this.usuariosService.setActionNewUser(this.abrirModal);
  }

  cargarUsuarios(): void {
    this.maestrosService
      .listar<Usuario>('core/usuarios', {
        search: this.queryRequest().search || '',
        resolveForwardRef: this.getFilter(),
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

  public setQueryRequest(req: QueryRequestType) {
    this.queryRequest.set(req);
  }

  public getFilter() {
    if (this.queryRequest() && this.queryRequest().filters && this.queryRequest().filters !== undefined) {
      return String(this.queryRequest().filters!['role'])
    }
    return '';
  }


}

export const layoutUsuarios = signal<LayoutConfig>({
    header: {
      title: 'Usuarios y Permisos',
      subtitle: 'Administración de Cuentas y Permisos de Usuarios',
      showSearch: true,
      showBackButton: true,
    } ,
    navbar: {
      showSearch: true,
      showFilters: true,
      links: [
        { label: 'Permisos y Roles de Usuario', route:'/usuarios/permisos' },
      ],
      actions: [
      ]
    } 
  })

  public setActionNewUser(action: () => void): void {
    if (this.auth.isAuthenticated() && this.auth.isAdmin()) {
      this.layoutUsuarios.update((current) => ({
        header: {
          ...current.header
        },
        navbar: {
          ...current.navbar,
          actions: [
            ...current.navbar?.actions!,
            {
              id: 'newUserAction',
              label: 'Nuevo Usuario',
              button: {
                variant: 'primary',
                size: 'md',
              },
              handler: action
            }
          ]
        }
      }))
    }
  }
