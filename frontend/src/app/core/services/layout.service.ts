import { Injectable, computed, inject, signal } from '@angular/core';
import { twMerge } from 'tailwind-merge';

import { BreakPointService } from './break-point.service';
import { FeatureListViewClasses } from '../../shared/components/components.interface';

import { NavbarItemAction } from '../../shared/components/navbar-item-action/navbar-item-action.component';
import { NavbarItemLink } from '../../shared/components/navbar-item-link/navbar-item-link.component';
import { DropdownMenu } from '../../shared/components/dropdown-menu/dropdown-menu.component';

export interface LayoutHeader {
  title?: string;
  subtitle?: string;
  showSearch?: boolean;
  showFilters?: boolean;
  showTitleTooltipInfo?: boolean;
  showBackButton?: boolean;
  hiddenBarOnScroll?: boolean;
  links?: NavbarItemLink[];
  actions?: NavbarItemAction[];
  dropdownMenus?: DropdownMenu[];
}

export interface LayoutNavbar {
  showSearch?: boolean;
  showFilters?: boolean;
  hiddenBarOnScroll?: boolean;
  links?: NavbarItemLink[];
  actions?: NavbarItemAction[];
  dropdownMenus?: DropdownMenu[];
}

export interface LayoutConfig {
  header?: LayoutHeader | null;
  navbar?: LayoutNavbar | null;
}

export interface FeatureListViewSearchClasses {
  container?: string;
  formSearch?: string;
  inputSearch?: string;
}

@Injectable({ 
  providedIn: 'root' 
})
export class LayoutService {
  private bp = inject(BreakPointService);

  public layoutHeader = signal<LayoutHeader | null>(null);
  public layoutNavbar = signal<LayoutNavbar | null>(null);
  public isMobileMenuOpen = signal<boolean>(false);
  public isDesktopMenuOpen = signal<boolean>(true);
  public isShowTooltipInfo = signal<boolean>(false);

  public lyFeatureListViewClasses = signal<FeatureListViewClasses>({})
 
  public layoutFeatureListViewSearchClasses = signal<FeatureListViewSearchClasses>({
    container: '',
    formSearch: '',
    inputSearch: '',
  })

  // PROPIEDADES DEL SIDEBAR MENU
  public toggleDesktopMenu() {
    this.isDesktopMenuOpen.update((current) => {
      return !current;
    })
  }

  public setDesktopMenuOpen() {
    this.isDesktopMenuOpen.set(true);
  }

  // PROPIEDADES DEL LAYOUT HEADER
  public setLayoutHeader(config: Partial<LayoutHeader>): void {
    this.layoutHeader.set({
      ...config
    });
  }

  public patchLayoutHeader(partial: Partial<LayoutHeader>): void {
    if (!this.layoutHeader()) this.resetLayoutHeader();
    this.layoutHeader.update((current) => ({
      ...current,
      ...partial
    }));
  }

  public resetLayoutHeader(): void {
    this.layoutHeader.set({});
  }

  // PROPIEDADES DEL LAYOUT NAVBAR
  public setLayoutNavbar(config: Partial<LayoutNavbar>): void {
    this.layoutNavbar.set({
      ...config
    });
  }

  public patchLayoutNavbar(partial: Partial<LayoutNavbar>): void {
    if (!this.layoutNavbar()) this.resetLayoutNavbar();
    this.layoutNavbar.update((current) => ({
      ...current,
      ...partial
    }));
  }

  public resetLayoutNavbar(): void {
    this.layoutHeader.set({});
  }

  public setShowTooltipInfo(show: boolean = true): void {
    this.isShowTooltipInfo.set(show);
  }

  // CLASSES

  // public reloadClasses() {
  //   this.lyFeatureListViewClasses.update((current) => ({
  //     ...current,
  //     header: this.lyFeatureListViewHeader(),
  //     headerTitle: this.lyFeatureListViewTitle(),
  //     headerSubtitle: this.lyFeatureListViewSubtitle(),
  //   }))
  // }

  // // -----
  // private lyFeatureListViewHeader = computed(() => {
  //   if (this.bp.isFull_md() || this.bp.isFull_lg() || this.bp.isMobile_h()) {
  //     return twMerge(
  //       'flex flex-col gap-4 truncate',
  //     )
  //   }
  //   else {
  //     return twMerge(
  //       'flex flex-col w-full gap-4 truncate items-start',
  //     )
  //   }
  // })

  // // -----
  // private lyFeatureListViewTitle = computed(() => {
  //   if (this.bp.isFull_lg() || this.bp.isFull_md()) {
  //     return 'text-3xl font-light tracking-wide mb-1';
  //   }
  //   return twMerge(' text-xl font-light tracking-wide mb-1 ');
  // })

  // // -----
  // private lyFeatureListViewSubtitle = computed(() => {
  //   if (this.bp.isFull_lg() || this.bp.isFull_md()) {
  //     return twMerge('px-1 text-sm font-normal tracking-wider ');
  //   }
  //   return twMerge(' text-xs font-light  ');
  // })


  // // -----
  // public lyFeatureListViewSearch = computed(() => {
  //   const classes: FeatureListViewSearchClasses = {
  //     container: twMerge(
  //       'w-full flex flex-row',
  //       this.layoutFeatureListViewSearchClasses().container,
  //     ),
  //     formSearch: twMerge(
  //       'flex-1',
  //       this.layoutFeatureListViewSearchClasses().formSearch,
  //     ),
      
  //   }
  //   return classes;
  // })



}