import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { UserRole } from '../../core/auth/auth.models';
import { ThemeService } from '../../core/theme/theme.service';

interface NavItem {
  label: string;
  route: string;
  roles: UserRole[];
  section: 'OPERACIONES' | 'ADMINISTRACIÓN';
}

const ALL_ROLES: UserRole[] = ['ADMIN', 'SUPERVISOR', 'SELLER'];

const NAVIGATION_ITEMS: NavItem[] = [
  { label: 'Dashboard', route: '/dashboard', roles: ALL_ROLES, section: 'OPERACIONES' },
  { label: 'Inmuebles', route: '/building', roles: ALL_ROLES, section: 'OPERACIONES' },
  { label: 'Personas e Inquilinos', route: '/register', roles: ALL_ROLES, section: 'OPERACIONES' },
  { label: 'Contratos', route: '/contracts', roles: ALL_ROLES, section: 'OPERACIONES' },
  { label: 'Cobranza y Facturación', route: '/billing', roles: ALL_ROLES, section: 'OPERACIONES' },
  { label: 'Egresos y Mantenimiento', route: '/expenses', roles: ['ADMIN', 'SUPERVISOR'], section: 'OPERACIONES' },
  { label: 'Reportes y Comprobantes', route: '/reports', roles: ALL_ROLES, section: 'ADMINISTRACIÓN' },
  { label: 'Configuración de Empresa', route: '/settings', roles: ['ADMIN'], section: 'ADMINISTRACIÓN' },
];

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      
      <!-- Backdrop móvil -->
      @if (isSidebarOpen()) {
        <div
          (click)="isSidebarOpen.set(false)"
          class="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        ></div>
      }

      <!-- Sidebar (Drawer en móvil, fijo en escritorio) -->
      <aside
        [class.translate-x-0]="isSidebarOpen()"
        [class.-translate-x-full]="!isSidebarOpen()"
        class="fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0"
      >
        <!-- Marca -->
        <div class="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <a routerLink="/dashboard" class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-lg bg-brand-600 text-white font-bold flex items-center justify-center text-sm">
              KS
            </div>
            <span class="font-bold text-base tracking-tight text-slate-900 dark:text-white">
              EDM Rental
            </span>
          </a>

          <button
            type="button"
            (click)="isSidebarOpen.set(false)"
            class="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Cerrar menú"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Navegación filtrada por rol[cite: 1] -->
        <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <p class="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Operaciones
            </p>
            <ul class="space-y-1">
              @for (item of operationalNav(); track item.route) {
                <li>
                  <a
                    [routerLink]="item.route"
                    routerLinkActive="bg-brand-50 text-brand-700 font-semibold dark:bg-brand-950/60 dark:text-brand-300"
                    (click)="isSidebarOpen.set(false)"
                    class="flex items-center px-3 py-2.5 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                  >
                    {{ item.label }}
                  </a>
                </li>
              }
            </ul>
          </div>

          @if (adminNav().length > 0) {
            <div>
              <p class="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                Administración
              </p>
              <ul class="space-y-1">
                @for (item of adminNav(); track item.route) {
                  <li>
                    <a
                      [routerLink]="item.route"
                      routerLinkActive="bg-brand-50 text-brand-700 font-semibold dark:bg-brand-950/60 dark:text-brand-300"
                      (click)="isSidebarOpen.set(false)"
                      class="flex items-center px-3 py-2.5 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                    >
                      {{ item.label }}
                    </a>
                  </li>
                }
              </ul>
            </div>
          }
        </nav>

        <!-- Perfil del usuario activo -->
        <div class="p-4 border-t border-slate-200 dark:border-slate-800">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <p class="text-sm font-medium text-slate-900 dark:text-white truncate">
                {{ authService.currentUser()?.first_name || authService.currentUser()?.username }}
              </p>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                Rol: <span class="font-semibold">{{ authService.currentRole() }}</span>
              </p>
            </div>
            <button
              type="button"
              (click)="authService.logout()"
              class="px-2.5 py-1.5 text-xs font-medium rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors"
            >
              Salir
            </button>
          </div>
        </div>
      </aside>

      <!-- Contenedor principal -->
      <div class="flex-1 flex flex-col min-w-0">
        
        <!-- Topbar -->
        <header class="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div class="flex items-center gap-3">
            <button
              type="button"
              (click)="isSidebarOpen.set(true)"
              class="p-2 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Abrir menú"
            >
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <!-- Selector rápido de Empresa Activa (x-company-id) -->
            <div class="relative">
              <button
                type="button"
                (click)="isCompanyMenuOpen.update(v => !v)"
                class="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-brand-500 text-sm font-medium transition-colors"
              >
                <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span class="max-w-[180px] sm:max-w-[260px] truncate">
                  {{ authService.activeCompany()?.name ?? 'Seleccionar empresa' }}
                </span>
                <svg class="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              @if (isCompanyMenuOpen()) {
                <div class="absolute left-0 mt-2 w-72 rounded-xl bg-white dark:bg-slate-900 shadow-lg border border-slate-200 dark:border-slate-800 py-1.5 z-50">
                  <p class="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Cambiar Empresa Activa
                  </p>
                  @for (comp of authService.companies(); track comp.id) {
                    <button
                      type="button"
                      (click)="switchCompany(comp.id)"
                      class="w-full text-left px-3.5 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                    >
                      <span class="truncate" [class.font-semibold]="comp.id === authService.activeCompanyId()">
                        {{ comp.name }}
                      </span>
                      @if (comp.id === authService.activeCompanyId()) {
                        <span class="text-xs font-semibold text-brand-600 dark:text-brand-400">Activa</span>
                      }
                    </button>
                  }
                </div>
              }
            </div>
          </div>

          <!-- Acciones derechas del Topbar -->
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="themeService.toggleTheme()"
              class="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
              [attr.aria-label]="themeService.theme() === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'"
            >
              @if (themeService.theme() === 'dark') {
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              } @else {
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              }
            </button>
          </div>
        </header>

        <!-- Área de contenido de cada módulo -->
        <main class="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class MainLayoutComponent {
  readonly authService = inject(AuthService);
  readonly themeService = inject(ThemeService);
  private readonly router = inject(Router);

  readonly isSidebarOpen = signal(false);
  readonly isCompanyMenuOpen = signal(false);

  private readonly permittedNav = computed(() => {
    const role = this.authService.currentRole();
    if (!role) return [];
    return NAVIGATION_ITEMS.filter((item) => item.roles.includes(role));
  });

  readonly operationalNav = computed(() =>
    this.permittedNav().filter((item) => item.section === 'OPERACIONES')
  );

  readonly adminNav = computed(() =>
    this.permittedNav().filter((item) => item.section === 'ADMINISTRACIÓN')
  );

  switchCompany(companyId: number): void {
    this.isCompanyMenuOpen.set(false);
    if (companyId === this.authService.activeCompanyId()) return;

    this.authService.selectCompany(companyId);
    // Redirige al dashboard para recargar los indicadores de la nueva empresa activa
    this.router.navigate(['/dashboard']);
  }
}