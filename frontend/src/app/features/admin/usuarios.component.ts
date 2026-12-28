import { Component, OnInit, inject, HostListener, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { twMerge } from 'tailwind-merge';

import { AuthService } from '../../core/services/auth.service';
import { SearchService } from '../../core/services/search.service';
import { LayoutService } from '../../core/services/layout.service';
import { ViewportService } from '../../core/services/viewport.service';
import { BreakPointService } from '../../core/services/break-point.service';
import { UsuariosService, Usuario } from '../../core/services/usuarios.service';
import { ModalFormService } from '../../core/services/modal-form.service';

import { ModalFormComponent } from '../../shared/components/modal-form/modal-form.component';
import { CardboxComponent } from '../../shared/components/cardbox/cardbox.component';
import { FormUsuarioComponent } from './usuarios-form.component';
import { TooltipInfoComponent } from '../../shared/components/tooltip-info/tooltip-info.component';

import { 
  FilterGroup,
  FilterState,
  QueryRequestType,
} from '../../shared/components/components.interface';


@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, ModalFormComponent, CardboxComponent, FormUsuarioComponent, TooltipInfoComponent],
  templateUrl: './usuarios.component.html',
})
export class UsuariosComponent implements OnInit {
  private router = inject(Router);

  private sSearch = inject(SearchService);
  private sLayout = inject(LayoutService);
  private sAuth = inject(AuthService);
  private sUsuarios = inject(UsuariosService);
  private sModalForm = inject(ModalFormService);

  public bp = inject(BreakPointService);
  public vp = inject(ViewportService);

  public usuarios = signal<Usuario[]>([]);
  
  public user = signal<Usuario | null>(null);
  public userId = signal<number | null>(null);
  public isModalOpen = signal<boolean>(false);
  public isCardboxView = signal<boolean>(false);
  public isPanelVisible = signal<boolean>(true);

  public modalDescription = this.sModalForm.modalDescription;

  private searchControl = new FormControl('');
  private lastScrollY = 0;
  private readonly scrollThreshold = 10; 

  constructor() {
    this.searchControl.valueChanges.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed()
    ).subscribe(searchTerm => {
      this.sSearch.searchTerm.set(searchTerm || '');

    })
  }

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

  private filters = signal<FilterGroup[]>([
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
          id: 'operador',
          label: 'Operadores Administrativos',
          value: 'OPERADOR',
        },
        {
          id: 'lectura',
          label: 'Consultor',
          value: 'LECTURA',
        }
      ]
    },
    {
      id: 'is_active',
      title: 'Estado Activo',
      type: 'checkbox-multi',
      options: [
        {
          id: 'activos',
          label: 'Activos',
          value: 'true'
        },
        {
          id: 'inactivos',
          label: 'Inactivos',
          value: 'false'
        },
      ]
    }
  ])

  private filtersInitialValues: FilterState = {
    'role': '',
    'is_active': ['true', 'false'],
  }

  ngOnInit(): void {
    this.loadUsers();
    this.setCardboxView();
    if (this.sAuth.getUserRole().role === "OPERADOR") {
      this.sLayout.patchLayoutNavbar({
        actions: [
          {
            id: 'addNewUserAction',
            label: this.vp.isMobile() ? '' : 'Nuevo Usuario',
            icon: 'heroPlus',
            roles: ['ADMIN','OPERADOR'],
            customClasses: {},
            onClick: () => this.openModal()
          }
        ]
      });
    }
    this.sLayout.patchLayoutHeader({
      actions: [
        {
          id: 'toogleViewCardbox',
          icon: this.isCardboxView() ? 'heroSquares2x2' : 'heroTableCells',
          onClick: () => this.toggleView(),
          variant: 'secondary',
          customClasses: {
            button: twMerge(' px-2 py-2 '),
          }
        }
      ]
    })
    this.sSearch.filterGroups.set(this.filters());
    this.sSearch.setFilterInitialValues(this.filtersInitialValues);
  }

  // ===== PRIVATE METHODS =====

  private loadUsers(): void {
    this.sModalForm.isLoading.set(true);
    this.sUsuarios
      .getUsers({
        search: this.sSearch.searchTerm(),
        role: '',
        page_size: 10,
      })
      .subscribe((res) => this.usuarios.set(res.results));

    this.sModalForm.isLoading.set(false);
    this.sModalForm.msgSuccess.set('');
    this.sModalForm.msgError.set('');
    this.sModalForm.isEditMode.set(false);
  }

  private setCardboxView(value?: boolean): void {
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

  private setFormSettings(): void {
    this.sModalForm.modalTitle.set('Usuario del Sistema');
    if (this.sModalForm.isEditMode()) {
      this.sModalForm.modalDescription.set('Edición de Usuario');
      return;
    }
    this.sModalForm.modalDescription.set('Nuevo Registro de Usuario');
  }


  // ===== PUBLIC METHODS =====

  public openModal(user?: Usuario): void {
    this.sModalForm.msgSuccess.set('');
    this.sModalForm.msgError.set('');
    if (user) {
      this.userId.set(user.id);
      this.user.set(user);
    } else {
      this.userId.set(null);
      this.user.set(null);
    }
    this.setFormSettings();
    this.isModalOpen.set(true);
  }

  public closeModal(): void {
    this.isModalOpen.set(false);
  }

  public toggleView(): void {
    this.isCardboxView.update((current) => !current);
  }

  public onFormLoad(): void {
    console.log('Usuarios -> onFormLoad');
    this.setFormSettings();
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




}

