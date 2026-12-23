// import { ChangeDetectionStrategy, Component, OnInit, computed, inject, HostListener, signal } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { Router, RouterModule } from '@angular/router';
// import {
//   AbstractControl,
//   FormBuilder,
//   ReactiveFormsModule,
//   ValidationErrors,
//   Validators
// } from '@angular/forms';

// import { AuthService } from '../../core/services/auth.service';
// import { SearchService } from '../../core/services/search.service';
// import { LayoutService } from '../../core/services/layout.service';
// import { BreakPointService } from '../../core/services/break-point.service';
// import { UsuariosService, Usuario, UsuarioPayload } from '../../core/services/usuarios.service';

// import { ModalFormComponent } from '../../shared/components/modal-form/modal-form.component';
// import { CardboxComponent } from '../../shared/components/cardbox/cardbox.component';
// import { DynamicInputComponent, AutocompleteOption } from '../../shared/components/dynamic-input/dynamic-input.component';
// import { CheckboxComponent } from '../../shared/components/checkbox/checkbox.component';

// import { 
//   FilterGroup,
//   QueryRequestType,
// } from '../../shared/components/components.interface';
// import { twMerge } from 'tailwind-merge';
// import { FormUsuarioComponent } from './usuarios-form.component';


// @Component({
//   selector: 'app-usuarios',
//   standalone: true,
//   imports: [CommonModule, ModalFormComponent, CardboxComponent, DynamicInputComponent, ReactiveFormsModule, CheckboxComponent, FormUsuarioComponent],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   templateUrl: './usuarios.component copy.html',
// })
// export class UsuariosComponent implements OnInit {
//   private fb = inject(FormBuilder);
//   private router = inject(Router);
//   private search = inject(SearchService);
//   private layoutService = inject(LayoutService);

//   private auth = inject(AuthService);
//   private usuariosService = inject(UsuariosService);

//   public bp = inject(BreakPointService);

//   readonly usuarios = signal<Usuario[]>([]);
//   readonly isModalOpen = signal(false);
//   readonly editingId = signal<number | null>(null);
  
//   public userToEdit = signal<Usuario | null>(null);
//   public isEditMode = signal<boolean>(false);
//   public isLoading = signal<boolean>(false);
//   public serverError = signal<string>('');
//   public successMessage = signal<string>('');
//   public isCardboxView = signal<boolean>(false);
//   public isPanelVisible = signal<boolean>(true);
//   private lastScrollY = 0;
//   private readonly scrollThreshold = 10; 

//   @HostListener('window:scroll')
//   public onWindowScroll(): void {
//     const currentScrollY = window.scrollY;

//     if (currentScrollY <= 60) {
//       this.isPanelVisible.set(true);
//       this.lastScrollY = currentScrollY;
//       return;
//     }

//     const diff = currentScrollY + this.lastScrollY;

//     if (Math.abs(diff) < this.scrollThreshold) {
//       return;
//     }

//     if (diff > 0) {
//       this.isPanelVisible.set(false);
//     } else {
//       this.isPanelVisible.set(true);
//     }

//     this.lastScrollY = currentScrollY;
//   }

//   public userForm = this.fb.group(
//     {
//       username: ['', [Validators.required, Validators.minLength(4)]],
//       first_name: [''],
//       last_name: [''],
//       email: ['', [Validators.required, Validators.email]],
//       phone: [''],
//       role: ['OPERADOR', [Validators.required]],
//       password: ['', [Validators.required, Validators.minLength(8)]],
//       password_confirm: ['', [Validators.required]],
//       is_active: [true],
//     },
//     { validators: this.passwordMatchValidator }
//   );

//   public queryRequest = signal<QueryRequestType>({});

//   public filters = signal<FilterGroup[]>([
//     {
//       id: 'role',
//       title: 'Permisos de Usuarios',
//       type: "radio",
//       options: [
//         {
//           id: 'allUsers',
//           label: 'Todos los Usuarios',
//           value: '',
//         },
//         {
//           id: 'admin',
//           label: 'Administradores',
//           value: 'ADMIN',
//         },
//         {
//           id: 'operator',
//           label: 'Operadores',
//           value: 'OPERADOR',
//         },
//         {
//           id: 'lectura',
//           label: 'Consultor',
//           value: 'LECTURA',
//         }
//       ]
//     }
//   ])

//   public roleOptions: AutocompleteOption<string>[] = [
//     {label: "Administrador", value: "ADMIN"},
//     {label: "Operador", value: "OPERADOR"},
//     {label: "Consultor", value: "LECTURA"},
//   ]

//   ngOnInit(): void {
//     this.loadingUsers();
//     if (this.auth.getUserRole().role === "ADMIN") {
//       this.layoutService.patchLayoutNavbar({
//         actions: [
//           {
//             id: 'addNewUserAction',
//             label: 'Nuevo Usuario',
//             icon: 'heroPlus',
//             roles: ['ADMIN'],
//             click: () => this.openUserModal()
//           }
//         ]
//       });
//     }
//     this.layoutService.patchLayoutHeader({
//       actions: [
//         {
//           id: 'toogleViewCardbox',
//           icon: this.isCardboxView() ? 'heroSquares2x2' : 'heroTableCells',
//           click: this.toggleView,

//         }
//       ]
//     })
//     const user = this.userToEdit();
//     if (user) {
//       this.loadUser(user)
//     }
//   }

//   private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
//     const password = group.get('password')?.value;
//     const confirmPassword = group.get('confirmPassword')?.value;

//     if (!password || !confirmPassword) return null;
//     return password === confirmPassword ? null : { passwordMismatch: true };
//   }

//   public getErrorMessage(controlName: string): string {
//     const control = this.userForm.get(controlName);
//     if (!control || (!control.touched && !control.dirty)) return '';

//     if (control.hasError('required')) return 'This field is required.';
//     if (control.hasError('email')) return 'Please enter a valid email address.';
//     if (control.hasError('minlength')) {
//       const requiredLength = control.getError('minlength').requiredLength;
//       return `Must be at least ${requiredLength} characters.`;
//     }
//     if (controlName === 'confirmPassword' && this.userForm.hasError('passwordMismatch')) {
//       return 'Passwords do not match.';
//     }

//     return '';
//   }

//   public onSubmit(): void {
//     if (this.userForm.invalid) {
//       this.userForm.markAllAsTouched();
//       return;
//     }

//     this.isLoading.set(true);
//     this.serverError.set('');
//     this.successMessage.set('');

//     const { 
//       username, 
//       email, 
//       phone, 
//       password,
//       first_name,
//       last_name,
//       role,
//       is_active
//     } = this.userForm.getRawValue();

//     // Payload listo para enviar a tu endpoint de registro en Django
//     const payload: Partial<UsuarioPayload> = {
//       username: username!,
//       password: password!,
//       email: email!,
//       phone: phone || '',
//       first_name: first_name || '',
//       last_name: last_name || '',
//       role: role || 'LECTURA',
//       is_active: is_active!
//     };

//     console.log('Register payload:', payload);

//     this.usuariosService.createUser(payload).subscribe({
//       next: () => {
//         this.isLoading.set(false);
//         this.successMessage.set('Usuario creado exitosamente!');
//         this.userForm.reset();
//       },
//       error: (err) => {
//         this.isLoading.set(false);
//         this.serverError.set(err.error?.detail || 'No se pudo completar el registro del Usuario.');
//       }
//     });
//   }

//   loadingUsers(): void {
//     this.usuariosService
//       .getUsers({
//         search: this.queryRequest().search || '',
//         resolveForwardRef: this.getFilter(),
//         page_size: 200,
//       })
//       .subscribe((res) => this.usuarios.set(res.results));
//   }

//   public loadUser(record: Usuario): void {
//     this.isEditMode.set(true);

//     this.userForm.patchValue({
//       username: record.username,
//       first_name: record.first_name,
//       last_name: record.last_name,
//       email: record.email,
//       phone: record.phone,
//       role: record.role,
//       is_active: record.is_active,
//     });

//     this.userForm.markAsPristine();
//   }

//   openUserModal(u?: Usuario): void {
//     this.successMessage.set('');
//     this.serverError.set('');
//     if (u) {
//       this.editingId.set(u.id);
//       this.loadUser(u);
//     } else {
//       this.editingId.set(null);
//       this.userForm.reset();
//     }
//     this.isModalOpen.set(true);
//   }

//   // guardar(): void {
//   //   if (!this.formularioValido()) return;
//   //   this.guardando.set(true);
//   //   this.errorMsg.set('');

//   //   const id = this.editandoId();
//   //   const datos = { ...this.form() };
//   //   const payload: Record<string, unknown> = {
//   //     username: datos.username.trim(),
//   //     email: datos.email.trim(),
//   //     first_name: datos.first_name.trim(),
//   //     last_name: datos.last_name.trim(),
//   //     role: datos.role,
//   //     phone: datos.phone.trim(),
//   //     is_active: datos.is_active,
//   //   };
//   //   if (datos.password.trim()) {
//   //     payload['password'] = datos.password.trim();
//   //   }

//   //   const peticion$ = id
//   //     ? this.maestrosService.actualizar<Usuario>('core/usuarios', id, payload)
//   //     : this.maestrosService.crear<Usuario>('core/usuarios', payload);

//   //   peticion$.subscribe({
//   //     next: () => {
//   //       this.guardando.set(false);
//   //       this.isModalOpen.set(false);
//   //       this.cargarUsuarios();
//   //     },
//   //     error: (err) => {
//   //       this.guardando.set(false);
//   //       this.errorMsg.set(err.error?.detail || JSON.stringify(err.error) || 'Error al guardar el usuario.');
//   //     },
//   //   });
//   // }

//   // toggleEstado(u: Usuario): void {
//   //   this.maestrosService
//   //     .actualizar<Usuario>('core/usuarios', u.id, { is_active: !u.is_active })
//   //     .subscribe(() => this.cargarUsuarios());
//   // }

//   public setQueryRequest(req: QueryRequestType) {
//     this.queryRequest.set(req);
//   }

//   public getFilter() {
//     if (this.queryRequest() && this.queryRequest().filters && this.queryRequest().filters !== undefined) {
//       return String(this.queryRequest().filters!['role'])
//     }
//     return '';
//   }

//   public getFullname(user: Usuario): string {
//     if (user.first_name) {
//       return String(`${user.first_name} ${user.last_name}`).trim();
//     }
//     return user.username;
//   }

//   public fetchUserById(id: number): void {
//     this.isLoading.set(true);
//     this.usuariosService.getUserById(id).subscribe({
//       next: (record) => {
//         this.loadUser(record);
//         this.isLoading.set(false);
//       },
//       error: (error) => {
//         this.isLoading.set(false)
//       },
//     });
//   }

//   public toggleView(): void {
//     this.isCardboxView.update((current) => !current);
//   }

//   public closeModal(): void {
//     this.isModalOpen.set(false);
//   }

//   public changeIsActive(): boolean {
//     const value = this.userForm.getRawValue()
//     const is_active = value.is_active === true ? true : false
//     this.userForm.patchValue({
//       ...value,
//       is_active: is_active
//     })
//     return is_active;
//   }

// }

