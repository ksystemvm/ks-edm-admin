import { ChangeDetectionStrategy, Component, inject, signal, OnInit, input, DestroyRef } from '@angular/core';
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

import { AuthService } from '../core/services/auth.service';
import { MaestrosService, MaestrosEndpoints } from '../core/services/maestros.service';
import { BreakPointService } from '../core/services/break-point.service';
import { LayoutService, NavbarConfig } from '../core/services/layout.service';

import { DynamicInputComponent } from '../shared/components/dynamic-input/dynamic-input.component';
import { DropdownMenuComponent, DropdownMenuItem } from '../shared/components/dropdown-menu/dropdown-menu.component';
import { NavbarItemLinkComponent, NavbarItemLink } from '../shared/components/navbar-item-link/navbar-item-link.component';
import { NavbarItemActionComponent, NavbarItemAction } from '../shared/components/navbar-item-action/navbar-item-action.component';

import { LayoutMainViewClasses } from '../shared/components/components.interface';
import { Edificio } from '../core/models/api.models';
import { environment } from '../../environments/environment';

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

  public title = input<string>('');
  public subtitle = input<string>('');

  readonly edificio = signal<Edificio | null>(null); 

  public classes = signal<LayoutMainViewClasses>({
    mainContainer: twMerge(
      ' bg-slate-100 dark:bg-slate-800 ',
    ),
    headerMobile: twMerge(
      ' bg-white dark:bg-slate-900 ',
      ' border-b border-slate-200 dark:border-slate-700 ',
      ' shadow-xs '
    ),
    headerMobileTitle: twMerge(
      ' text-slate-900 dark:text-slate-100 ',
      ' select-none cursor-pointer ',
      ' font-semibold text-xl',
    ),
    
  })

  public nav = this.layoutService.navbarConfig;

  ngOnInit(): void {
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
}