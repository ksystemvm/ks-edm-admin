// import { ChangeDetectionStrategy, Component, inject, signal, OnInit, HostListener, DestroyRef, computed, effect } from '@angular/core';
// import { CommonModule, Location } from '@angular/common';
// import { 
//   Router, 
//   RouterLink, 
//   RouterLinkActive, 
//   RouterOutlet, 
//   NavigationEnd,
//   ActivatedRoute,
//   RouterModule
// } from '@angular/router';
// import { filter, map } from 'rxjs/operators';
// import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
// import { twMerge } from 'tailwind-merge';
// import { NgIcon } from '@ng-icons/core';

// import { AuthService } from '../../core/services/auth.service';
// import { MaestrosService, MaestrosEndpoints } from '../../core/services/maestros.service';
// import { BreakPointService } from '../../core/services/break-point.service';
// import { ViewportService } from '../../core/services/viewport.service';
// import { LayoutService, LayoutConfig, LayoutHeader, LayoutNavbar } from '../../core/services/layout.service';

// import { DynamicInputComponent } from '../../shared/components/dynamic-input/dynamic-input.component';
// import { FilterDropdownComponent } from '../../shared/components/filter-dropdown/filter-dropdown.component';
// import { DropdownMenuComponent } from '../../shared/components/dropdown-menu/dropdown-menu.component';
// import { NavbarItemLinkComponent } from '../../shared/components/navbar-item-link/navbar-item-link.component';
// import { NavbarItemActionComponent } from '../../shared/components/navbar-item-action/navbar-item-action.component';

// import { Edificio } from '../../core/models/api.models';
// import { environment } from '../../../environments/environment';

// export interface LayoutMainViewClasses {
//   mainContainer?: string;
//   header?: string;
//   headerContainer?: string;
//   headerBackButton?: string;
//   headerTitle?: string;
//   headerSubtitleSection?: string;
//   headerSubtitle?: string;
//   headerDesktopMenuButton?: string;
//   headerMobileMenuButton?: string;
//   navbar?: string;
// }

// @Component({
//   selector: 'app-main-layout',
//   standalone: true,
//   imports: [
//     CommonModule, 
//     RouterOutlet, 
//     RouterLink, 
//     RouterLinkActive,
//     RouterModule,
//     DynamicInputComponent,
//     DropdownMenuComponent,
//     FilterDropdownComponent,
//     NavbarItemLinkComponent,
//     NavbarItemActionComponent,
//     NgIcon,
//   ],
//   changeDetection: ChangeDetectionStrategy.OnPush,
//   templateUrl: './main-layout.component.html',
// })
// export class MainLayoutComponent implements OnInit {
//   private router = inject(Router);
//   private activatedRoute = inject(ActivatedRoute);
//   private destroyRef = inject(DestroyRef);
//   private location = inject(Location);
//   private viewport = inject(ViewportService);
  
//   public layoutService = inject(LayoutService);
//   public readonly auth = inject(AuthService);
//   public readonly bp = inject(BreakPointService);
//   public readonly maestrosService = inject(MaestrosService);
  
//   protected readonly env = environment;

//   readonly edificio = signal<Edificio | null>(null); 

//   public classes = signal<LayoutMainViewClasses>({});

//   public header = this.layoutService.layoutHeader;
//   public navbar = this.layoutService.layoutNavbar;
//   public isHeaderVisible = signal<boolean>(true);
//   public isNavbarVisible = signal<boolean>(true);
//   private lastScrollY = 0;
//   private readonly scrollThreshold = 10;

//   ngOnInit(): void {
//     this.setClasses();
//     this.layoutService.setDesktopMenuOpen();
//     this.syncLayoutWithRoute();
//     this.router.events
//       .pipe(
//         filter((event) => event instanceof NavigationEnd),
//         map(() => this.getDeepestRouteData()),
//         takeUntilDestroyed(this.destroyRef)
//       )
//       .subscribe((layoutData) => {
//         this.layoutService.setLayoutHeader(layoutData?.header || {});
//         this.layoutService.setLayoutNavbar(layoutData?.navbar || {});
//       });    
//     this.cargarDatos();
//   }

//   constructor() {
//     effect(() => {
//       this.onWindowScroll();
//     })
//   }

//   @HostListener('window:scroll')
//   public onWindowScroll(): void {
//     const currentScrollY = window.scrollY;

//     if (currentScrollY <= 60) {
//       this.isHeaderVisible.set(true);
//       this.isNavbarVisible.set(true);
//       this.lastScrollY = currentScrollY;
//       return;
//     }

//     const diff = currentScrollY + this.lastScrollY;

//     if (Math.abs(diff) < this.scrollThreshold) {
//       return;
//     }

//     if (diff > 0) {
//       if (this.header() !== null && this.header()!.hiddenBarOnScroll === true) {this.isHeaderVisible.set(false);}
//       if (this.navbar() !== null && this.navbar()!.hiddenBarOnScroll === true) {this.isNavbarVisible.set(false);}
//     } else {
//       if (this.header() !== null && this.header()!.hiddenBarOnScroll === true) {this.isHeaderVisible.set(true);}
//       if (this.navbar() !== null && this.navbar()!.hiddenBarOnScroll === true) {this.isNavbarVisible.set(true);}
//     }

//     this.lastScrollY = currentScrollY;
//     console.log('LastScrollY', this.lastScrollY);
//   }

//   public onContainerScroll(event: Event): void {
//     const target = event.target as HTMLElement;
//     const currentScrollY = target.scrollTop;
//     if (currentScrollY <= 60) {
//       this.isHeaderVisible.set(true);
//       this.isNavbarVisible.set(true);
//       this.lastScrollY = currentScrollY;
//       return;
//     }

//     const diff = currentScrollY + this.lastScrollY;

//     if (Math.abs(diff) < this.scrollThreshold) {
//       return;
//     }

//     if (diff > 0) {
//       if (this.header() !== null && this.header()!.hiddenBarOnScroll === true) {this.isHeaderVisible.set(false);}
//       if (this.navbar() !== null && this.navbar()!.hiddenBarOnScroll === true) {this.isNavbarVisible.set(false);}
//     } else {
//       if (this.header() !== null && this.header()!.hiddenBarOnScroll === true) {this.isHeaderVisible.set(true);}
//       if (this.navbar() !== null && this.navbar()!.hiddenBarOnScroll === true) {this.isNavbarVisible.set(true);}
//     }

//     this.lastScrollY = currentScrollY;
//     console.log('LastScrollY', this.lastScrollY);
//   }

//   cargarDatos(): void {
//     this.maestrosService.listar<Edificio>(MaestrosEndpoints.Edificio, { page_size: 20 }).subscribe((res) => {
//       if (res.results[0]) {
//         this.edificio.set({ ...res.results[0] });
//       }
//     });
//   }

//   private syncLayoutWithRoute(): void {
//     const layoutData = this.getDeepestRouteData();
//     if (layoutData) {
//       this.layoutService.setLayoutHeader(layoutData?.header ?? {});
//       this.layoutService.setLayoutNavbar(layoutData?.navbar ?? {});
//     }
//   }

//   private getDeepestRouteData(): Partial<LayoutConfig> | undefined {
//     let route = this.activatedRoute;
//     while (route.firstChild) {
//       route = route.firstChild;
//     }
//     return route.snapshot.data['layout'];
//   }

//   public goBack(): void {
//     this.location.back();
//   }

//   public setClasses() {
//     this.classes.set({
//       mainContainer: twMerge(
//         ' h-dvh w-dvw flex ',
//         ' bg-slate-100 dark:bg-slate-800 font-roboto',
//       ),
//       headerContainer: twMerge(
//         ' sticky top-0 z-30 transition-all duration-300 ease-in-out ',
//         this.isCompactHeader() ? 'py-1.5' : 'py-0',
//         this.isNavbarVisible() ? 'translate-y-0' : '-translate-y-full'

//       ),
//       header: twMerge(
//         ' bg-amber-500 dark:bg-slate-900 ',
//         ' border-b border-slate-200 dark:border-slate-700 ',
//         ' shadow-xs ',
//         // this.headerClass(),
//       ),
//       headerBackButton: twMerge(
//         ' text-2xl text-slate-800 ',
//         ' hover:bg-amber-600 hover:text-slate-900 ',
//         ' dark:hover:bg-slate-900 dark:hover:text-slate-200 ',
//       ),
//       headerTitle: twMerge(
//         ' text-slate-800 dark:text-slate-100 ',
//         ' select-none cursor-pointer ',
//         this.headerTitleClasses(),
//       ),
//       headerDesktopMenuButton: twMerge(
//         ' text-2xl text-slate-800 ',
//         ' hover:bg-amber-600 hover:text-slate-900 ',
//         ' dark:hover:bg-slate-900 dark:hover:text-slate-200 ',
//       ),
//       headerMobileMenuButton: twMerge(
//         ' text-2xl text-slate-800 ',
//         ' hover:bg-amber-600 hover:text-slate-900 ',
//         ' dark:hover:bg-slate-900 dark:hover:text-slate-200 ',
//       ),
//       headerSubtitleSection: twMerge(
//         ' bg-slate-900 ',
//       ),
//       headerSubtitle: twMerge(
//         ' text-olive-300'
//       ),
//       navbar: twMerge(
//         ' bg-slate-200 dark:bg-slate-800 '
//       )
//     })
    
//   }

//   private headerTitleClasses = computed(() => {
//     if (this.viewport.isDesktop()) {
//       return twMerge(' font-light text-3xl ')
//     }
//     else if (this.viewport.isTablet()) {
//       return twMerge(' font-light text-3xl ')
//     }
//     else if (this.viewport.isMobile()) {
//       return twMerge(' font-semibold text-xl ')
//     }
//     return '';
//   })

//   public readonly isCompactHeader = computed<boolean>(() => {
//     return this.viewport.isHeightBelow(500);
//   });  


// }