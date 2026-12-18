import { Component, input, signal, OnInit, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { twMerge } from 'tailwind-merge';

import { ButtonComponent, Button } from '../button/button.component';

export interface NavbarItemActionClasses {
  itemActionContainer?: string;
  iconContainer?: string;
  icon?: string;
  label?: string;
}

export interface NavbarItemAction {
  id?: string;
  button?: Button;
  label?: string;
  icon?: string;
  handler?: () => void;
  customClasses?: NavbarItemActionClasses;
}

@Component({
  selector: 'app-navbar-item-action',
  imports: [CommonModule, NgIcon, ButtonComponent],
  standalone: true,
  templateUrl: './navbar-item-action.component.html'
})
export class NavbarItemActionComponent implements OnInit {
  public id = input<string>('');
  public label = input<string>('');
  public icon = input<string>('');
  public customClasses = input<NavbarItemActionClasses>({});
  public button = input<Button>({});
  public onClickHandler = output<MouseEvent>();
  
  public classes = signal<NavbarItemActionClasses>({});

  ngOnInit(): void {
    this.setClasses();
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
    })
    
  }

}