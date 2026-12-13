import { Component, computed, effect, ElementRef, HostListener, inject, input, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { heroChevronDown, heroCheck } from '@ng-icons/heroicons/outline';

import { LayoutService } from '../../../core/services/layout.service';
import { twMerge } from 'tailwind-merge';
import { ThemeService } from '../../../core/services/theme.service';
import { 
  FiltersService, 
  FilterGroup,
  FilterOption,
  FilterState,
} from '../../../core/services/filters.service';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface DropdownMenuItem extends FilterGroup {
  itemtype: 'header' | 'link' | 'button' | 'divider';
  icon?: string;
  iconSize?: IconSize;
  route?: string;
  action?: () => void;
  danger?: boolean;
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
  private readonly eRef = inject(ElementRef);
  private readonly themeService = inject(ThemeService);
  private readonly filters = inject(FiltersService);

  readonly items = input.required<DropdownMenuItem[]>();
  readonly label = input<string>('');
  readonly icon = input<string>('');
  readonly iconSize = input<IconSize>('xl');
  readonly iconColorLight = input<string>('');
  readonly iconColorDark = input<string>('');
  readonly align = input<'left' | 'right'>('right');
  readonly headerTitle = input<string>('');
  readonly headerSubtitle = input<string>('');
  readonly showBackground = input<boolean>(true);
  readonly showLabel = input<boolean>(true);
  readonly showToggle = input<boolean>(true);
  
  protected readonly isOpen = signal(false);

  ngOnInit(): void {
    this.filters.resetFilters();
  }

  constructor() {
    effect(() => {
      this.items();
      console.log(this.items());
    })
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

  protected setIconButtonSize = computed(() => {
    var iconSize = this.iconSize();
    if (this.showLabel()) {
      switch (this.iconSize()) {
        case 'xl':
          iconSize = 'lg';
          break;
        case 'lg':
          iconSize = 'md';
          break;
        case 'md':
          iconSize = 'sm';
          break;
        default:
          iconSize = 'xs';
      }
    }
    return iconSize == 'xl' ? 'text-4xl' : iconSize == 'lg' ? 'text-3xl' : iconSize == 'md' ? 'text-2xl' : iconSize == 'sm' ? 'text-xl' : iconSize == 'xs' ? 'text-lg' : 'text-2xl' 
  })

  protected setIconColor = computed(() => {
    if (this.iconColorDark() && this.iconColorLight()) {
      if (this.themeService.theme() === "dark") {
        return `color: ${this.iconColorDark()};`
      }
      else if (this.themeService.theme() === "light") {
        return `color: ${this.iconColorLight()};`
      }
    } 
    return this.themeService.theme() === "dark" ? `color: ${'#cad5e2'};` : `color: ${'#62748e'};`
  })

  setIconItemSize(size: IconSize)  {
    return size == 'xl' ? 'text-4xl' : size == 'lg' ? 'text-3xl' : size == 'md' ? 'text-2xl' : size == 'sm' ? 'text-xl' : size == 'xs' ? 'text-lg' : 'text-2xl' 
  }

  setClasses(baseClasses: string | string[], customClasses: string | string[]): string {
    return twMerge(baseClasses, customClasses);
  }

}