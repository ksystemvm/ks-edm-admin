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
      // {
      //   path: 'dashboard',
      //   loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
      // },
      // // Aquí agregaremos las rutas de Register y Rentals más adelante
      // { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },
  { 
    path: '**', 
    redirectTo: '/dashboard' 
  }
];
