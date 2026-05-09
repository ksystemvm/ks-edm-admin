import { Routes } from '@angular/router';
import { LoginComponent } from './core/auth/login/login.component';
import { authGuard } from './core/guards/auth-guard';
import { MainLayoutComponent } from './shared/layouts/main-layout/main-layout.component';
import { environment } from '../environments/environment';

export const routes: Routes = [
  { 
    path: 'login', 
    component: LoginComponent, 
    title: 'Login' 
  },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      {
        path: 'buildings',
        loadComponent: () => import('./features/register/buildings/buildings.component').then(m => m.BuildingsComponent),
        title: `${environment.appTitle} - Edificios`,
        // canActivate: [authGuard],
        // data: { 
        //   roles: ['ADMIN', 'MANAGER'] // ¡Aquí inyectamos los roles de tu backend!
        // }
      },      
      {
        path: 'buildings/create',
        loadComponent: () => import('./features/register/building-form/building-form.component').then(m => m.BuildingFormComponent)
      },
      {
        path: 'buildings/edit/:id',
        loadComponent: () => import('./features/register/building-form/building-form.component').then(m => m.BuildingFormComponent)
      },
      {
        path: 'buildings/manage/:id',
        loadComponent: () => import('./features/register/building-detail/building-detail.component').then(m => m.BuildingDetailComponent)
      },
      {
        path: 'tenants',
        loadComponent: () => import('./features/register/tenants/tenants.component').then(m => m.TenantsComponent),
        title: `${environment.appTitle} - Inquilinos`,
      },
      { path: 'inquilinos/nuevo', loadComponent: () => import('./features/register/tenant-form/tenant-form.component').then(m => m.TenantFormComponent) },
      { path: 'inquilinos/editar/:id', loadComponent: () => import('./features/register/tenant-form/tenant-form.component').then(m => m.TenantFormComponent) },
      {
        path: 'rentals',
        loadComponent: () => import('./features/rentals/rentals-list/rentals.component').then( (m => m.RentalsComponent))
      },
      {
        path: 'rentals/create',
        loadComponent: () => import('./features/rentals/rental-form/rental-form.component').then(m => m.RentalFormComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },
  { 
    path: '**', 
    redirectTo: '/dashboard' 
  }
];
