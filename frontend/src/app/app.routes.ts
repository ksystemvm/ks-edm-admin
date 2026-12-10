import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './layout/main-layout.component';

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
      // Rutas listas para conectar los módulos de Movimientos, Contratos, Propiedades, Terceros y Usuarios:
      // { path: 'usuarios', canActivate: [adminGuard], loadComponent: ... }
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];