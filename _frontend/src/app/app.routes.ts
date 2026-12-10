import { Routes } from '@angular/router';
import {
  authGuard,
  companyGuard,
  guestGuard,
  roleGuard,
} from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./features/auth/login/login.component').then((m) => m.LoginComponent),
      },
      {
        path: 'select-company',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/auth/select-company/select-company.component').then(
            (m) => m.SelectCompanyComponent
          ),
      },
      { path: '', redirectTo: 'login', pathMatch: 'full' },
    ],
  },
  // {
  //   path: '',
  //   canActivate: [companyGuard],
  //   loadComponent: () => import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
  //   children: [
  //     {
  //       // path: 'dashboard',
  //       // loadComponent: () =>
  //       //   import('./features/dashboard/dashboard.component').then(
  //       //     (m) => m.DashboardComponent
  //       //   ),
  //     },
  //     {
  //       // path: 'building',
  //       // loadChildren: () =>
  //       //   import('./features/building/building.routes').then(
  //       //     (m) => m.BUILDING_ROUTES
  //       //   ),
  //     },
  //     {
  //       // path: 'register',
  //       // loadChildren: () =>
  //       //   import('./features/register/register.routes').then(
  //       //     (m) => m.REGISTER_ROUTES
  //       //   ),
  //     },
  //     {
  //       // path: 'contracts',
  //       // loadChildren: () =>
  //       //   import('./features/contracts/contracts.routes').then(
  //       //     (m) => m.CONTRACTS_ROUTES
  //       //   ),
  //     },
  //     {
  //       // path: 'billing',
  //       // loadChildren: () =>
  //       //   import('./features/billing/billing.routes').then(
  //       //     (m) => m.BILLING_ROUTES
  //       //   ),
  //     },
  //     {
  //       // path: 'expenses',
  //       // canActivate: [roleGuard(['ADMIN', 'SUPERVISOR'])],
  //       // loadChildren: () =>
  //       //   import('./features/expenses/expenses.routes').then(
  //       //     (m) => m.EXPENSES_ROUTES
  //       //   ),
  //     },
  //     {
  //       // path: 'reports',
  //       // loadChildren: () =>
  //       //   import('./features/reports/reports.routes').then(
  //       //     (m) => m.REPORTS_ROUTES
  //       //   ),
  //     },
  //     {
  //       // path: 'settings',
  //       // canActivate: [roleGuard(['ADMIN'])],
  //       // loadChildren: () =>
  //       //   import('./features/settings/settings.routes').then(
  //       //     (m) => m.SETTINGS_ROUTES
  //       //   ),
  //     },
  //     { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  //   ],
  // },
  { path: '**', redirectTo: 'dashboard' },
];