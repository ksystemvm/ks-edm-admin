import { Component, computed, effect, ElementRef, HostListener, inject, input, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { twMerge } from 'tailwind-merge';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroChevronDown, heroCheck } from '@ng-icons/heroicons/outline';

import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface DropdownMenuClasses {
  button?: string;
  panel?: string;
  icon?: string;
  label?: string;
  toggle?: string;
  titleContainer?: string;
  title?: string;
  subtitle?: string;
  itemsMenu?: string;
  itemsLink?: string;
  itemsAction?: string;
  itemsDivider?: string;
}

export interface DropdownMenuItem {
  id?: string;
  label?: string;
  type?: 'header' | 'link' | 'button' | 'divider';
  icon?: string;
  iconClasses?: string;
  route?: string;
  action?: () => void;
  danger?: boolean;
  roles?: string[];
}

export interface DropdownMenu {
  id?: string;
  label?: string;
  icon?: string;
  align?: 'left' | 'right';
  title?: string;
  subtitle?: string;
  showBackground?: boolean;
  showLabel?: boolean;
  showToggle?: boolean;
  showInMobile?: boolean;
  items?: DropdownMenuItem[];
  classes?: DropdownMenuClasses;
}

@Component({
  selector: 'app-dropdown-menu',
  imports: [CommonModule, RouterLink, NgIcon],
  viewProviders: [
    provideIcons({ heroChevronDown, heroCheck }),
  ],
  standalone: true,
  templateUrl: './dropdown-menu.component.html'
})
export class DropdownMenuComponent implements OnInit {
  private eRef = inject(ElementRef);
  private themeService = inject(ThemeService);
  private authService = inject(AuthService);

  private userRole = signal<string>('');

  public id = input<string>('');
  public items = input<DropdownMenuItem[]>([]);
  public label = input<string>('');
  public icon = input<string>('');
  public align = input<'left' | 'right'>('right');
  public title = input<string>('');
  public subtitle = input<string>('');
  public showBackground = input<boolean>(true);
  public showLabel = input<boolean>(true);
  public showToggle = input<boolean>(true);
  public customClasses = input<DropdownMenuClasses>({});
  
  
  public isOpen = signal(false);
  public classes = signal<DropdownMenuClasses>({});


  constructor() {
    effect(() => {
      this.items();
    })
  }

  ngOnInit(): void {
    this.setClasses();
    this.getUserRole();
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: Event): void {
    if (this.isOpen() && !this.eRef.nativeElement.contains(event.target)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.close();
    }
  }

  toggle(): void {
    this.isOpen.update(v => !v);
  }

  close(): void {
    this.isOpen.set(false);
  }

  protected handleItemClick(item: DropdownMenuItem): void {
    this.close();
    if (item.action) {
      item.action();
    }
  }

  private getUserRole(): void {
    this.userRole.set((this.authService.currentUser()?.role) as string)
  }

  public itemForUserRole(item: DropdownMenuItem): boolean {
    if (item.roles && item.roles.length > 0) {
      return this.userRole() in (item?.roles!);
    }
    return true;
  }


  // protected setIconButtonSize = computed(() => {
  //   var iconSize = this.iconSize();
  //   if (this.showLabel()) {
  //     switch (this.iconSize()) {
  //       case 'xl':
  //         iconSize = 'lg';
  //         break;
  //       case 'lg':
  //         iconSize = 'md';
  //         break;
  //       case 'md':
  //         iconSize = 'sm';
  //         break;
  //       default:
  //         iconSize = 'xs';
  //     }
  //   }
  //   return iconSize == 'xl' ? 'text-4xl' : iconSize == 'lg' ? 'text-3xl' : iconSize == 'md' ? 'text-2xl' : iconSize == 'sm' ? 'text-xl' : iconSize == 'xs' ? 'text-lg' : 'text-2xl' 
  // })

  // protected setIconColor = computed(() => {
  //   if (this.iconColorDark() && this.iconColorLight()) {
  //     if (this.themeService.theme() === "dark") {
  //       return `color: ${this.iconColorDark()};`
  //     }
  //     else if (this.themeService.theme() === "light") {
  //       return `color: ${this.iconColorLight()};`
  //     }
  //   } 
  //   return this.themeService.theme() === "dark" ? `color: ${'#cad5e2'};` : `color: ${'#62748e'};`
  // })

  // setIconItemSize(size: IconSize)  {
  //   return size == 'xl' ? 'text-4xl' : size == 'lg' ? 'text-3xl' : size == 'md' ? 'text-2xl' : size == 'sm' ? 'text-xl' : size == 'xs' ? 'text-lg' : 'text-2xl' 
  // }

  setClasses() {
    this.classes.set({
      button: twMerge(
        'text-slate-700 dark:text-slate-300',
        this.showBackground() 
          ? twMerge(' rounded-lg gap-2 px-3 py-1.5 shadow-2xs border ') 
          : twMerge(' rounded-full gap-2 p-1.5 '),
        this.showBackground() 
          ? twMerge(' border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 ') 
          : twMerge(' hover:bg-slate-100 dark:hover:bg-slate-700/80 '),
        this.showBackground()
          ? twMerge(' hover:bg-slate-200 dark:hover:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100 ')
          : twMerge(''),
      ),
      panel: twMerge(
        ' bg-slate-100 dark:bg-slate-700 ',
        ' border border-slate-400 dark:border-slate-500 ',
        ' shadow-xl dark:shadow-lg dark:shadow-slate-700/60 ',
        this.align() === 'right' 
          ? 'right-0 origin-top-right' 
          : 'left-0 origin-top-left',
        ''

      ),
      icon: twMerge(
        ''
      ),
      label: twMerge(
        ''
      ),
      toggle: twMerge(
        ''
      ),
      titleContainer: twMerge(
        'border-b border-slate-300 dark:border-slate-400'
      ),
      title: twMerge(
        ''
      ),
      subtitle: twMerge(
        ''
      ),
    })
  }

}