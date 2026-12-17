import { ChangeDetectionStrategy, Component, inject, signal, OnInit, input, DestroyRef, computed } from '@angular/core';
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

import { AuthService } from '../../core/services/auth.service';
import { MaestrosService, MaestrosEndpoints } from '../../core/services/maestros.service';
import { BreakPointService } from '../../core/services/break-point.service';
import { LayoutService, NavbarConfig } from '../../core/services/layout.service';

import { DynamicInputComponent } from '../../shared/components/dynamic-input/dynamic-input.component';
import { DropdownMenuComponent, DropdownMenuItem } from '../../shared/components/dropdown-menu/dropdown-menu.component';
import { NavbarItemLinkComponent, NavbarItemLink } from '../../shared/components/navbar-item-link/navbar-item-link.component';
import { NavbarItemActionComponent, NavbarItemAction } from '../../shared/components/navbar-item-action/navbar-item-action.component';

import { Edificio } from '../../core/models/api.models';
import { environment } from '../../../environments/environment';

export interface LayoutMainViewClasses {
  mainContainer?: string;
  header?: string;
  headerTitle?: string;
  headerSubtitle?: string;
  headerSidebarButton?: string;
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
    NavbarItemLinkComponent,
    NavbarItemActionComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent implements OnInit {
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  private location = inject(Location);
  
  public layoutService = inject(LayoutService);

  public readonly auth = inject(AuthService);
  public readonly bp = inject(BreakPointService);
  public readonly maestrosService = inject(MaestrosService);
  
  protected readonly env = environment;

  readonly edificio = signal<Edificio | null>(null); 

  public classes = signal<LayoutMainViewClasses>({});

  public nav = this.layoutService.navbarConfig;

  ngOnInit(): void {
    this.setClasses();
    this.syncNavbarWithRoute();
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map(() => this.getDeepestRouteData()),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((navbarData) => {
        this.layoutService.setNavbarConfig(navbarData ?? {});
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

  private syncNavbarWithRoute(): void {
    const navbarData = this.getDeepestRouteData();
    this.layoutService.setNavbarConfig(navbarData ?? {});
  }

  private getDeepestRouteData(): Partial<NavbarConfig> | undefined {
    let route = this.activatedRoute;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.snapshot.data['navbar'];
  }

  public goBack(): void {
    this.location.back();
  }

  public setClasses() {
    this.classes.set({
      mainContainer: twMerge(
        ' bg-slate-100 dark:bg-slate-800 font-open-sans',
      ),
      header: twMerge(
        ' bg-white dark:bg-slate-900 ',
        ' border-b border-slate-200 dark:border-slate-700 ',
        ' shadow-xs '
      ),
      headerTitle: twMerge(
        ' text-slate-900 dark:text-slate-100 ',
        ' select-none cursor-pointer ',
        this.headerTitleClasses(),
      ),
          
    })
  }

  private headerTitleClasses = computed(() => {
    if (this.bp.isMin_lg()) {
      return twMerge(' font-light text-4xl ')
    }
    else if (this.bp.md()) {
      return twMerge(' font-light text-3xl ')
    }
    else if (this.bp.sm()) {
      return twMerge(' font-semibold text-xl ')
    }
    return '';
  })

}