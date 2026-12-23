import { Component, input, signal, OnInit, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { twMerge } from 'tailwind-merge';

import { ButtonComponent, ButtonClasses, Button } from '../button/button.component';
import { AuthService } from '../../../core/services/auth.service';

export interface NavbarItemAction extends Button  {
  roles?: string[];
}

@Component({
  selector: 'app-navbar-item-action',
  imports: [CommonModule, ButtonComponent],
  standalone: true,
  templateUrl: './navbar-item-action.component.html'
})
export class NavbarItemActionComponent extends ButtonComponent {
  private authService = inject(AuthService);

  private userRole = signal<string>('');

  public roles = input<string[]>([]);

  override ngOnInit(): void {
    super.ngOnInit();
    this.getUserRole();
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