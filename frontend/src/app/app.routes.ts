import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { LayoutConfig, LayoutHeader, LayoutNavbar } from './core/services/layout.service';


export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'estado-cuenta',
        loadComponent: () =>
          import('./features/finanzas/estado-cuenta.component').then((m) => m.EstadoCuentaComponent),
      },
      {
        path: 'movimientos',
        loadComponent: () =>
          import('./features/finanzas/movimientos.component').then((m) => m.MovimientosComponent),
      },
      {
        path: 'contratos',
        loadComponent: () =>
          import('./features/maestros/contratos.component').then((m) => m.ContratosComponent),
      },
      {
        path: 'inmuebles',
        loadComponent: () =>
          import('./features/maestros/inmuebles.component').then((m) => m.InmueblesComponent),
      },
      {
        path: 'terceros',
        loadComponent: () =>
          import('./features/maestros/terceros.component').then((m) => m.TercerosComponent),
      },
      {
        path: 'tasas-cambio',
        loadComponent: () =>
          import('./features/maestros/tasas-cambio.component').then((m) => m.TasasCambioComponent),
      },
      {
        path: 'usuarios',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('./features/admin/usuarios.component').then((m) => m.UsuariosComponent),
        data: {
          layout: {
            header: {
              title: 'Usuarios y Permisos',
              subtitle: 'Administración de Cuentas y Permisos de Usuarios',
              showSearch: true,
              showBackButton: true,
              showTitleTooltipInfo: true,
            } satisfies Partial<LayoutHeader>,
            navbar: {
              showSearch: true,
              showFilters: true,
              links: [
                { 
                  label: 'Permisos y Roles de Usuario', 
                  roles: ['ADMIN'],
                  route:'/usuarios/permisos' 
                },
                { 
                  label: 'Permisos y Roles de Usuario', 
                  roles: ['ADMIN'],
                  route:'/usuarios/permisos1' 
                },
                { 
                  label: 'Permisos y Roles de Usuario', 
                  roles: ['ADMIN'],
                  route:'/usuarios/permisos2' 
                },
                { 
                  label: 'Permisos y Roles de Usuario', 
                  roles: ['ADMIN'],
                  route:'/usuarios/permisos3' 
                },
                { 
                  label: 'Permisos y Roles de Usuario', 
                  roles: ['ADMIN'],
                  route:'/usuarios/permisos4' 
                },
              ],
              actions: [
              ]
            } satisfies Partial<LayoutNavbar>,
          } satisfies Partial<LayoutConfig>
        }
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];