import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TenantService } from '../services/tenant.service';

@Component({
  selector: 'app-tenants',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './tenants.component.html'
})
export class TenantsComponent implements OnInit {
  public tenantService = inject(TenantService);

  ngOnInit(): void {
    this.tenantService.getTenants().subscribe();
  }

  deleteTenant(id: number, name: string) {
    if (confirm(`¿Estás seguro de eliminar al inquilino "${name}"?`)) {
      this.tenantService.deleteTenant(id).subscribe({
        error: () => alert('No se pudo eliminar. Es posible que tenga contratos activos.')
      });
    }
  }
}