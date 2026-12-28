import { ChangeDetectionStrategy, Component, inject, signal, OnInit, DestroyRef, computed } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { 
  Router, 
  RouterLink, 
  RouterLinkActive, 
  RouterOutlet, 
  NavigationEnd,
  ActivatedRoute,
  RouterModule
} from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { twMerge } from 'tailwind-merge';
import { NgIcon } from '@ng-icons/core';

import { AuthService } from '../../core/services/auth.service';
import { MaestrosService, MaestrosEndpoints } from '../../core/services/maestros.service';
import { BreakPointService } from '../../core/services/break-point.service';
import { ViewportService } from '../../core/services/viewport.service';
import { LayoutService, LayoutConfig, LayoutHeader, LayoutNavbar } from '../../core/services/layout.service';
import { SearchService } from '../../core/services/search.service';

import { DynamicInputComponent } from '../../shared/components/dynamic-input/dynamic-input.component';
import { FilterDropdownComponent } from '../../shared/components/filter-dropdown/filter-dropdown.component';
import { DropdownMenuComponent } from '../../shared/components/dropdown-menu/dropdown-menu.component';
import { NavbarItemLinkComponent, NavbarItemLinkClasses } from '../../shared/components/navbar-item-link/navbar-item-link.component';
import { NavbarItemActionComponent } from '../../shared/components/navbar-item-action/navbar-item-action.component';
import { TooltipInfoComponent, TooltipInfoClasses } from '../../shared/components/tooltip-info/tooltip-info.component';

import { Edificio } from '../../core/models/api.models';
import { environment } from '../../../environments/environment';

export interface LayoutMainViewClasses {
  mainContainer?: string;
  header?: string;
  headerContainer?: string;
  headerBackButton?: string;
  headerTitle?: string;
  headerSubtitleInfoButton?: string;
  headerSubtitleSection?: string;
  headerSubtitle?: string;
  headerDesktopMenuButton?: string;
  headerMobileMenuButton?: string;
  navbar?: string;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule, 
    RouterOutlet, 
    RouterLink, 
    RouterLinkActive,
    RouterModule,
    DynamicInputComponent,
    DropdownMenuComponent,
    FilterDropdownComponent,
    NavbarItemLinkComponent,
    NavbarItemActionComponent,
    NgIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent implements OnInit {
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private location = inject(Location);
  private sViewport = inject(ViewportService);
  
  public sLayout = inject(LayoutService);
  public sSearch = inject(SearchService);

  public readonly auth = inject(AuthService);
  public readonly bp = inject(BreakPointService);
  public readonly maestrosService = inject(MaestrosService);
  
  protected readonly env = environment;

  readonly edificio = signal<Edificio | null>(null); 

  public classes = signal<LayoutMainViewClasses>({});

  public header = this.sLayout.layoutHeader;
  public navbar = this.sLayout.layoutNavbar;
  public isHeaderVisible = signal<boolean>(true);
  public isNavbarVisible = signal<boolean>(true);

  ngOnInit(): void {
    this.setClasses();
    this.sLayout.setDesktopMenuOpen();
    this.syncLayoutWithRoute();
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map(() => this.getDeepestRouteData()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((layoutData) => {
        this.sLayout.setLayoutHeader(layoutData?.header || {});
        this.sLayout.setLayoutNavbar(layoutData?.navbar || {});
      });    
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.maestrosService.listar<Edificio>(MaestrosEndpoints.Edificio, { page_size: 20 }).subscribe((res) => {
      if (res.results[0]) {
        this.edificio.set({ ...res.results[0] });
      }
    });
  }

  private syncLayoutWithRoute(): void {
    const layoutData = this.getDeepestRouteData();
    if (layoutData) {
      this.sLayout.setLayoutHeader(layoutData?.header ?? {});
      this.sLayout.setLayoutNavbar(layoutData?.navbar ?? {});
    }
  }

  private getDeepestRouteData(): Partial<LayoutConfig> | undefined {
    let route = this.activatedRoute;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.snapshot.data['layout'];
  }

  public goBack(): void {
    this.location.back();
  }

  public setClasses() {
    this.classes.set({
      mainContainer: twMerge(
        // ' bg-slate-100 dark:bg-slate-800 ',
        ' font-roboto '
      ),
      headerContainer: twMerge(
        ' sticky top-0 z-30 ',
        ' bg-amber-500 ',
      ),
      header: twMerge(
        ' bg-amber-500 dark:bg-slate-900 ',
        // ' border-b border-slate-200 dark:border-slate-700 ',
        // ' shadow-xs ',
        // this.headerClass(),
      ),
      headerBackButton: twMerge(
        ' text-2xl text-slate-800 ',
        ' hover:bg-amber-600 hover:text-slate-900 ',
        ' dark:hover:bg-slate-900 dark:hover:text-slate-200 ',
      ),
      headerTitle: twMerge(
        ' text-slate-800 dark:text-slate-100 ',
        ' select-none cursor-pointer ',
        this.headerTitleClasses(),
      ),
      headerDesktopMenuButton: twMerge(
        ' text-2xl text-slate-800 ',
        ' hover:bg-amber-600 hover:text-slate-900 ',
        ' dark:hover:bg-slate-900 dark:hover:text-slate-200 ',
      ),
      headerMobileMenuButton: twMerge(
        ' text-2xl text-slate-800 ',
        ' hover:bg-amber-600 hover:text-slate-900 ',
        ' dark:hover:bg-slate-900 dark:hover:text-slate-200 ',
      ),
      headerSubtitleSection: twMerge(
        ' bg-slate-900 ',
      ),
      headerSubtitle: twMerge(
        ' text-olive-300'
      ),
      navbar: twMerge(
        '  '
      ),
    })
    
  }

  public headerTitleClasses = computed(() => {
    if (this.sViewport.isDesktop()) {
      return twMerge(' font-light text-3xl ')
    }
    else if (this.sViewport.isTablet()) {
      return twMerge(' font-light text-3xl ')
    }
    else if (this.sViewport.isMobile()) {
      return twMerge(' font-semibold text-xl ')
    }
    return '';
  });

  public navbarLinksClasses = computed(() => {
    const linkClasses: NavbarItemLinkClasses = {
      itemLinkContainer: twMerge(
        '  '
      ),
      itemLinkActive: twMerge(
        ' bg-amber-600 '
      ),
      itemLinkBase: twMerge(
        ' px-2 py-3  hover:bg-amber-600/60 rounded-md '
      ),
      label: twMerge(
        ' text-slate-800 text-xs font-semibold text-nowrap'
      )
    }
    return linkClasses;
  });

  public readonly isCompactHeader = computed<boolean>(() => {
    return this.sViewport.isHeightBelow(500);
  });  

  public onSearchChanged(value: string): void {
    this.sSearch.searchTerm.set(value);
  }

}