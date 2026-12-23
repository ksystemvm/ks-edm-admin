import { Component, OnInit, inject, HostListener, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { twMerge } from 'tailwind-merge';

import { AuthService } from '../../core/services/auth.service';
import { SearchService } from '../../core/services/search.service';
import { LayoutService } from '../../core/services/layout.service';
import { ViewportService } from '../../core/services/viewport.service';
import { BreakPointService } from '../../core/services/break-point.service';
import { UsuariosService, Usuario, UsuarioPayload } from '../../core/services/usuarios.service';

import { ModalFormComponent } from '../../shared/components/modal-form/modal-form.component';
import { CardboxComponent } from '../../shared/components/cardbox/cardbox.component';
import { FormUsuarioComponent } from './usuarios-form.component';

import { 
  FilterGroup,
  QueryRequestType,
} from '../../shared/components/components.interface';


@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, ModalFormComponent, CardboxComponent, FormUsuarioComponent],
  templateUrl: './usuarios.component.html',
})
export class UsuariosComponent implements OnInit {
  private router = inject(Router);
  private search = inject(SearchService);
  private layoutService = inject(LayoutService);

  private auth = inject(AuthService);
  private usuariosService = inject(UsuariosService);

  public bp = inject(BreakPointService);
  public vp = inject(ViewportService);

  readonly usuarios = signal<Usuario[]>([]);
  readonly isModalOpen = signal(false);
  public userId = signal<number | null>(null);
  
  public user = signal<Usuario | null>(null);
  public isEditMode = signal<boolean>(false);
  public isLoading = signal<boolean>(false);
  public serverError = signal<string>('');
  public successMessage = signal<string>('');
  public isCardboxView = signal<boolean>(false);
  public isPanelVisible = signal<boolean>(true);
  private lastScrollY = 0;
  private readonly scrollThreshold = 10; 

  @HostListener('window:scroll')
  public onWindowScroll(): void {
    const currentScrollY = window.scrollY;

    if (currentScrollY <= 60) {
      this.isPanelVisible.set(true);
      this.lastScrollY = currentScrollY;
      return;
    }

    const diff = currentScrollY + this.lastScrollY;

    if (Math.abs(diff) < this.scrollThreshold) {
      return;
    }

    if (diff > 0) {
      this.isPanelVisible.set(false);
    } else {
      this.isPanelVisible.set(true);
    }

    this.lastScrollY = currentScrollY;
  }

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

  ngOnInit(): void {
    this.loadingUsers();
    this.setCardboxView();
    if (this.auth.getUserRole().role === "OPERADOR") {
      this.layoutService.patchLayoutNavbar({
        actions: [
          {
            id: 'addNewUserAction',
            label: this.vp.isMobile() ? '' : 'Nuevo Usuario',
            icon: 'heroPlus',
            roles: ['ADMIN','OPERADOR'],
            customClasses: {},
            onClick: () => this.openUserModal()
          }
        ]
      });
    }
    this.layoutService.patchLayoutHeader({
      actions: [
        {
          id: 'toogleViewCardbox',
          icon: this.isCardboxView() ? 'heroSquares2x2' : 'heroTableCells',
          onClick: this.toggleView,
          variant: 'secondary',
          customClasses: {
            button: twMerge(' px-2 py-2 '),
          }
        }
      ]
    })
  }

  loadingUsers(): void {
    this.usuariosService
      .getUsers({
        search: this.queryRequest().search || '',
        resolveForwardRef: this.getFilter(),
        page_size: 200,
      })
      .subscribe((res) => this.usuarios.set(res.results));
  }

  openUserModal(u?: Usuario): void {
    this.successMessage.set('');
    this.serverError.set('');
    if (u) {
      this.userId.set(u.id);
      this.user.set(u);
    } else {
      this.userId.set(null);
      this.user.set(null);
    }
    this.isModalOpen.set(true);
  }

  // guardar(): void {
  //   if (!this.formularioValido()) return;
  //   this.guardando.set(true);
  //   this.errorMsg.set('');

  //   const id = this.editandoId();
  //   const datos = { ...this.form() };
  //   const payload: Record<string, unknown> = {
  //     username: datos.username.trim(),
  //     email: datos.email.trim(),
  //     first_name: datos.first_name.trim(),
  //     last_name: datos.last_name.trim(),
  //     role: datos.role,
  //     phone: datos.phone.trim(),
  //     is_active: datos.is_active,
  //   };
  //   if (datos.password.trim()) {
  //     payload['password'] = datos.password.trim();
  //   }

  //   const peticion$ = id
  //     ? this.maestrosService.actualizar<Usuario>('core/usuarios', id, payload)
  //     : this.maestrosService.crear<Usuario>('core/usuarios', payload);

  //   peticion$.subscribe({
  //     next: () => {
  //       this.guardando.set(false);
  //       this.isModalOpen.set(false);
  //       this.cargarUsuarios();
  //     },
  //     error: (err) => {
  //       this.guardando.set(false);
  //       this.errorMsg.set(err.error?.detail || JSON.stringify(err.error) || 'Error al guardar el usuario.');
  //     },
  //   });
  // }

  // toggleEstado(u: Usuario): void {
  //   this.maestrosService
  //     .actualizar<Usuario>('core/usuarios', u.id, { is_active: !u.is_active })
  //     .subscribe(() => this.cargarUsuarios());
  // }

  public setQueryRequest(req: QueryRequestType) {
    this.queryRequest.set(req);
  }

  public getFilter() {
    if (this.queryRequest() && this.queryRequest().filters && this.queryRequest().filters !== undefined) {
      return String(this.queryRequest().filters!['role'])
    }
    return '';
  }

  public getFullname(user: Usuario): string {
    if (user.first_name) {
      return String(`${user.first_name} ${user.last_name}`).trim();
    }
    return user.username;
  }

  public toggleView(): void {
    this.isCardboxView.update((current) => !current);
  }

  public closeModal(): void {
    this.isModalOpen.set(false);
  }

  public setCardboxView(value?: boolean): void {
    if (value !== undefined) {
      this.isCardboxView.set(value);
      return;
    }
    else if ((this.vp.isMobile() && this.vp.isPortrait())) {
      this.isCardboxView.set(true);
      return;
    }
    this.isCardboxView.set(false);
  }

}

