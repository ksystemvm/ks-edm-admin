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


@Component({
  selector: 'app-form-usuario',
  standalone: true,
  imports: [CommonModule, DynamicInputComponent, ReactiveFormsModule, CheckboxComponent, ButtonComponent],
  templateUrl: './usuarios-form.component.html',
})
export class FormUsuarioComponent implements OnInit {
  private fb = inject(FormBuilder);

  private auth = inject(AuthService);
  private usuariosService = inject(UsuariosService);

  public bp = inject(BreakPointService);

  public user = input<Usuario | null>(null);

  public isEditMode = output<boolean>();
  public isLoading = output<boolean>();
  public serverError = output<string>();
  public successMessage = output<string>();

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
      this.id.set(user.id);
      this.fetchUserById();
    }
  }

  private passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;

    if (!password || !confirmPassword) return null;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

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
    this.setServerError(msg);   
    return msg;
  }

  public onSubmit(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    this.setIsLoading(true);
    this.setServerError('');
    this.setSuccessMessage('');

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

    this.usuariosService.createUser(payload).subscribe({
      next: () => {
        this.setIsLoading(false);
        this.setSuccessMessage('Usuario creado exitosamente!');
        this.userForm.reset();
      },
      error: (err) => {
        this.setIsLoading(false);
        this.setServerError(err.error?.detail || 'No se pudo completar el registro del Usuario.');
      }
    });
  }

  public loadUser(record: Usuario): void {
    this.setIsEditMode();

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
      this.setIsLoading(true);
      this.usuariosService.getUserById(userId).subscribe({
        next: (record) => {
          this.loadUser(record); 
          this.setIsLoading(false);
        },
        error: (err) => {
          this.setIsLoading(false);
          console.log(err);
          this.setServerError(err.error?.detail);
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

  public setIsEditMode() {
    if (this.user() && this.id()) {
      this.isEditMode.emit(true);
    }
    this.isEditMode.emit(false);
  }

  public setIsLoading(value: boolean = true) {
    this.isLoading.emit(value);
  }

  public setServerError(msg: string = '') {
    this.serverError.emit(msg);
  }

  public setSuccessMessage(msg: string = '') {
    this.successMessage.emit(msg);
  }

}

