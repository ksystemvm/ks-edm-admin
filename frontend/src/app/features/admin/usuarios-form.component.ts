import { Component, OnInit, inject, signal, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { twMerge } from 'tailwind-merge';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';

import { AuthService } from '../../core/services/auth.service';
import { SearchService } from '../../core/services/search.service';
import { BreakPointService } from '../../core/services/break-point.service';
import { UsuariosService, Usuario, UsuarioPayload } from '../../core/services/usuarios.service';

import { ButtonComponent } from '../../shared/components/button/button.component';
import { DynamicInputComponent, AutocompleteOption } from '../../shared/components/dynamic-input/dynamic-input.component';
import { CheckboxComponent } from '../../shared/components/checkbox/checkbox.component';
import { ModalFormService } from '../../core/services/modal-form.service';


@Component({
  selector: 'app-form-usuario',
  standalone: true,
  imports: [CommonModule, DynamicInputComponent, ReactiveFormsModule, CheckboxComponent, ButtonComponent],
  templateUrl: './usuarios-form.component.html',
})
export class FormUsuarioComponent implements OnInit {
  private fb = inject(FormBuilder);
  private sAuth = inject(AuthService);
  private sUsuarios = inject(UsuariosService);
  private sModalForm = inject(ModalFormService);

  public bp = inject(BreakPointService);

  public user = input<Usuario | null>(null);
  public onFormLoad = output();
  public id = signal<number | null>(null);

  public userForm = this.fb.group(
    {
      username: ['', [Validators.required, Validators.minLength(4)]],
      first_name: [''],
      last_name: [''],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      role: ['OPERADOR', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      password_confirm: ['', [Validators.required]],
      is_active: [true],
    },
    { validators: this.passwordMatchValidator }
  );

  public roleOptions: AutocompleteOption<string>[] = [
    {label: "Administrador", value: "ADMIN"},
    {label: "Operador", value: "OPERADOR"},
    {label: "Consultor", value: "LECTURA"},
  ]

  ngOnInit(): void {
    const user = this.user();
    if (user) {
      console.log('UserForm -> Usuario:', this.user());
      this.id.set(user.id);
      this.fetchUserById();
    }
    this.setEditMode();
    this.onFormLoad.emit();
  }

  // ===== PRIVATE METHODS =====

  private setEditMode(): void {
    if (this.user() && this.id()) {
      this.sModalForm.setIsEditMode(true);
      console.log(this.sModalForm.isEditMode() ? 'EditMode: true' : 'EditMode: false')
      return;
    }
    this.sModalForm.setIsEditMode(false);
    console.log(this.sModalForm.isEditMode() ? 'EditMode: true' : 'EditMode: false')
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;

    if (!password || !confirmPassword) return null;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }


  // ===== PUBLIC METHODS =====

  public getErrorMessage(controlName: string): string {
    const control = this.userForm.get(controlName);
    let msg = '';
    if (!control || (!control.touched && !control.dirty)) msg = ''
    else if (control.hasError('required')) msg = 'This field is required.'
    else if (control.hasError('email')) msg = 'Please enter a valid email address.'
    else if (control.hasError('minlength')) {
      const requiredLength = control.getError('minlength').requiredLength;
      msg = `Must be at least ${requiredLength} characters.`;
    }
    else if (controlName === 'password_confirm' && this.userForm.hasError('passwordMismatch')) {
      msg = 'Passwords do not match.';
    }
    this.sModalForm.setMessageError(msg);
    return msg;
  }

  public onSubmit(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.sModalForm.setIsLoading(true);
    this.sModalForm.setMessageError('');
    this.sModalForm.setMessageSuccess('');

    const { 
      username, 
      email, 
      phone, 
      password,
      first_name,
      last_name,
      role,
      is_active
    } = this.userForm.getRawValue();

    const payload: Partial<UsuarioPayload> = {
      username: username!,
      password: password!,
      email: email!,
      phone: phone || '',
      first_name: first_name || '',
      last_name: last_name || '',
      role: role || 'LECTURA',
      is_active: is_active!
    };

    console.log('Register payload:', payload);

    this.sUsuarios.createUser(payload).subscribe({
      next: () => {
        this.sModalForm.setIsLoading(false);
        this.sModalForm.setMessageSuccess('Usuario creado exitosamente!');
        this.userForm.reset();
      },
      error: (err) => {
        this.sModalForm.setIsLoading(false);
        this.sModalForm.setMessageError(err.error?.detail || 'No se pudo completar el registro del Usuario.');
      }
    });
  }

  public loadUser(record: Usuario): void {
    this.sModalForm.setIsEditMode(true);

    this.userForm.patchValue({
      username: record.username,
      first_name: record.first_name,
      last_name: record.last_name,
      email: record.email,
      phone: record.phone,
      role: record.role,
      is_active: record.is_active,
    });

    this.userForm.markAsPristine();
  }

  public getFullname(user: Usuario): string {
    if (user.first_name) {
      return String(`${user.first_name} ${user.last_name}`).trim();
    }
    return user.username;
  }

  public fetchUserById(id?: number): void {
    const userId = id || this.id();
    if (userId) {
      this.sModalForm.setIsLoading(true);
      this.sUsuarios.getUserById(userId).subscribe({
        next: (record) => {
          this.loadUser(record);
          this.sModalForm.setIsLoading(false);
        },
        error: (err) => {
          this.sModalForm.setIsLoading(false);
          console.log(err);
          this.sModalForm.setMessageError(err.error?.detail);
        },
      });
    }
  }

  public changeIsActive(): boolean {
    const value = this.userForm.getRawValue()
    const is_active = value.is_active === true ? true : false
    this.userForm.patchValue({
      ...value,
      is_active: is_active
    })
    return is_active;
  }

  

  



}



