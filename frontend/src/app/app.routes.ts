import { Routes } from '@angular/router';
import { LoginComponent } from './core/auth/login/login.component';
import { authGuard } from './core/guards/auth-guard';
import { MainLayoutComponent } from './shared/layouts/main-layout/main-layout.component';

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
        // canActivate: [authGuard],
        // data: { 
        //   roles: ['ADMIN', 'MANAGER'] // ¡Aquí inyectamos los roles de tu backend!
        // }
      },      
      {
        path: 'buildings/create',
        loadComponent: () => import('./features/register/building-form/building-form.component').then(m => m.BuildingFormComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },
  { 
    path: '**', 
    redirectTo: '/dashboard' 
  }
];
