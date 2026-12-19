import { Component, input, signal, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterModule } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { twMerge } from 'tailwind-merge';

import { AuthService } from '../../../core/services/auth.service';

export interface NavbarItemLinkClasses {
  itemLinkContainer?: string;
  itemLinkBase?: string;
  itemLinkActive?: string;
  iconContainer?: string;
  icon?: string;
  label?: string;
  labelContainer?: string;
}

export interface NavbarItemLink {
  id?: string;
  route?: string;
  label?: string;
  icon?: string;
  roles?: string[];
  customClasses?: NavbarItemLinkClasses;
}

@Component({
  selector: 'app-navbar-item-link',
  imports: [CommonModule, RouterLink, RouterModule, NgIcon],
  standalone: true,
  templateUrl: './navbar-item-link.component.html'
})
export class NavbarItemLinkComponent implements OnInit {
  private authService = inject(AuthService);

  private userRole = signal<string>('');

  public id = input<string>('');
  public route = input<string>('');
  public label = input<string>('');
  public icon = input<string>('');
  public roles = input<string[]>([]);
  public customClasses = input<NavbarItemLinkClasses>({});

  public classes = signal<NavbarItemLinkClasses>({});

  ngOnInit(): void {
    this.setClasses();
    this.getUserRole();
  }

  public setClasses() {
    this.classes.set({
      itemLinkContainer: twMerge(
        'relative inline-block text-left',
        this.customClasses().itemLinkContainer || '',
      ),
      itemLinkBase: twMerge(
        'text-slate-700 dark:text-slate-300',
        'hover:text-slate-800 dark:hover:text-slate-200',
        this.customClasses().itemLinkBase || '',
      ),
      itemLinkActive: twMerge(
        'text-indigo-700 font-medium',
        this.customClasses().itemLinkActive || '',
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
    })
    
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