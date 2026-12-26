import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';


@Injectable({ providedIn: 'root' })
export class ModalFormService {
  public modalTitle = signal<string>('');
  public modalDescription = signal<string>('');
  public isEditMode = signal<boolean>(false);
  public isLoading = signal<boolean>(false);
  public msgError = signal<string>('');
  public msgSuccess = signal<string>('');

  public setMessageSuccess(msg: string = '') {
    this.msgSuccess.set(msg);
  }

  public setMessageError(msg: string = '') {
    this.msgError.set(msg);
  }

  public setIsEditMode(value: boolean = true) {
    this.isEditMode.set(value);
  }

  public setIsLoading(value: boolean = true) {
    this.isLoading.set(value);
  }

}