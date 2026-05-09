// frontend\src\app\shared\layouts\main-layout\main-layout.ts

import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  // Importamos RouterOutlet para renderizar las sub-rutas y RouterLink para la navegación
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive], 
  templateUrl: './main-layout.component.html'
})
export class MainLayoutComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  // Leemos el Signal del usuario logueado
  user = this.authService.currentUser;

  consolePrint() {
    console.log(this.user());
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}