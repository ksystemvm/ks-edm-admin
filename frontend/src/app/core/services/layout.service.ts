import { Injectable, computed, inject, signal } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { twMerge } from 'tailwind-merge';
import { map } from 'rxjs';

import { BreakPointService } from './break-point.service';
import { FeatureListViewClasses } from '../../shared/components/components.interface';

import { NavbarItemAction } from '../../shared/components/navbar-item-action/navbar-item-action.component';
import { NavbarItemLink } from '../../shared/components/navbar-item-link/navbar-item-link.component';

export interface NavbarConfig {
  title?: string;
  subtitle?: string;
  showSearch?: boolean;
  showBackButton?: boolean;
  links?: NavbarItemLink[];
  actions?: NavbarItemAction[];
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
  private readonly bp = inject(BreakPointService);

  public navbarConfig = signal<NavbarConfig>({});
  public isMobileMenuOpen = signal<boolean>(false);

  private DEFAULT_NAVBAR: NavbarConfig = {
    title: 'Navbar',
    subtitle: 'Application Detail',
    showSearch: true,
    showBackButton: true,
    links: [],
    actions: [],
  }

  public lyFeatureListViewClasses = signal<FeatureListViewClasses>({})
 
  public layoutFeatureListViewSearchClasses = signal<FeatureListViewSearchClasses>({
    container: '',
    formSearch: '',
    inputSearch: '',
  })

  public setNavbarConfig(config: Partial<NavbarConfig>): void {
    this.navbarConfig.set({
      ...DEFAULT_NAVBAR_CONFIG,
      ...config
    });
  }

  public patchNavbar(partial: Partial<NavbarConfig>): void {
    this.navbarConfig.update((current) => ({
      ...current,
      ...partial
    }));
  }

  public resetNavbar(): void {
    this.navbarConfig.set({
      
    });
  }

  public reloadClasses() {
    this.lyFeatureListViewClasses.update((current) => ({
      ...current,
      header: this.lyFeatureListViewHeader(),
      headerTitle: this.lyFeatureListViewTitle(),
      headerSubtitle: this.lyFeatureListViewSubtitle(),
    }))
  }

  // -----
  private lyFeatureListViewHeader = computed(() => {
    if (this.bp.isFull_md() || this.bp.isFull_lg() || this.bp.isMobile_h()) {
      return twMerge(
        'flex flex-row justify-between gap-4 py-1 truncate items-start',
      )
    }
    else {
      return twMerge(
        'flex flex-col w-full gap-4 truncate items-start',
      )
    }
  })

  // -----
  private lyFeatureListViewTitle = computed(() => {
    if (this.bp.isFull_lg() || this.bp.isFull_md()) {
      return 'text-3xl font-light tracking-wide mb-1';
    }
    return twMerge(' text-xl font-light tracking-wide mb-1 ');
  })

  // -----
  private lyFeatureListViewSubtitle = computed(() => {
    if (this.bp.isFull_lg() || this.bp.isFull_md()) {
      return twMerge('px-1 text-sm font-normal tracking-wider ');
    }
    return twMerge(' text-xs font-light  ');
  })


  // -----
  public lyFeatureListViewSearch = computed(() => {
    const classes: FeatureListViewSearchClasses = {
      container: twMerge(
        'w-full flex flex-row',
        this.layoutFeatureListViewSearchClasses().container,
      ),
      formSearch: twMerge(
        'flex-1',
        this.layoutFeatureListViewSearchClasses().formSearch,
      ),
      
    }
    return classes;
  })



}