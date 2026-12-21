import { Component, input, signal, OnInit, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { twMerge } from 'tailwind-merge';

import { ButtonComponent, ButtonClasses } from '../button/button.component';
import { AuthService } from '../../../core/services/auth.service';

export interface NavbarItemActionClasses {
  itemActionContainer?: string;
  iconContainer?: string;
  icon?: string;
  label?: string;
  button?: string;
}

export interface NavbarItemAction {
  id?: string;
  button?: ButtonClasses;
  label?: string;
  icon?: string;
  handler?: () => void;
  roles?: string[];
  customClasses?: NavbarItemActionClasses;
}

@Component({
  selector: 'app-navbar-item-action',
  imports: [CommonModule, NgIcon, ButtonComponent],
  standalone: true,
  templateUrl: './navbar-item-action.component.html'
})
export class NavbarItemActionComponent implements OnInit {
  private authService = inject(AuthService);

  private userRole = signal<string>('');

  public id = input<string>('');
  public label = input<string>('');
  public icon = input<string>('');
  public customClasses = input<NavbarItemActionClasses>({});
  public roles = input<string[]>([]);
  public onClickHandler = output<MouseEvent>();
  
  public classes = signal<NavbarItemActionClasses>({});

  ngOnInit(): void {
    this.setClasses();
    this.getUserRole();
  }

  public setClasses() {
    this.classes.set({
      itemActionContainer: twMerge(
        'relative inline-block text-left',
        this.customClasses().itemActionContainer || '',
      ),
      icon: twMerge(
        'text-lg',
        this.customClasses().icon || '',
      ),
      iconContainer: twMerge(
        '',
        this.customClasses().iconContainer || '',
      ),
      label: twMerge(
        'text-base',
        this.customClasses().label || '',
      ),
      button: twMerge(
        this.customClasses().button || '',
        this.button().customClasses || '',
      ),
    })
    
  }

  public onClick(event: MouseEvent) {
    this.onClickHandler.emit(event);
  }

  private getUserRole(): void {
    this.userRole.set((this.authService.currentUser()?.role) as string)
  }

  public itemForUserRole(): boolean {
    if (this.roles() && this.roles().length > 0) {
      return this.userRole() in (this.roles());
    }
    return true;
  }




}