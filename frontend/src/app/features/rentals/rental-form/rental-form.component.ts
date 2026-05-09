import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';

// Servicios del módulo Register (para leer inmuebles e inquilinos)
import { BuildingService } from '../../register/services/building.service';
import { PropertyService } from '../../register/services/property.service';
import { TenantService } from '../../register/services/tenant.service';

// Servicio del módulo Rentals
import { RentalService } from '../services/rental.service';

@Component({
  selector: 'app-rental-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './rental-form.component.html'
})
export class RentalFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  // Inyectamos los servicios
  public buildingService = inject(BuildingService);
  public propertyService = inject(PropertyService);
  public tenantService = inject(TenantService);
  private rentalService = inject(RentalService);

  rentalId: number | null = null;
  isSubmitting = signal(false);

  // Formulario reactivo
  rentalForm = this.fb.group({
    building_helper: [null as number | null], // Campo auxiliar, NO se envía a Django
    property: [null as number | null, [Validators.required]], // FK a Property
    tenant: [null as number | null, [Validators.required]], // FK a Tenant
    date_entry: ['', [Validators.required]],
    date_discharge: [null as string | null],
  });

  ngOnInit(): void {
    // 1. Cargamos los catálogos base iniciales
    this.buildingService.getBuildings().subscribe();
    this.tenantService.getTenants().subscribe();

    // 2. Escuchamos cambios en el select de Edificios (La magia de RxJS)
    this.rentalForm.get('building_helper')?.valueChanges.subscribe(buildingId => {
      if (buildingId) {
        // Limpiamos el local seleccionado previamente
        this.rentalForm.get('property')?.setValue(null);
        // Filtramos las propiedades de ese edificio que estén disponibles (AVAILABLE)
        this.propertyService.getProperties({ 
          floor__building: buildingId,
          property_state: 'AVAILABLE' // Asumiendo que tu backend filtra por estado
        }).subscribe();
      }
    });

    // 3. Revisamos si es Edición
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.rentalId = +id;
      // Lógica de carga para edición (simplificada por ahora)
    }
  }

  onSubmit() {
    if (this.rentalForm.invalid) {
      this.rentalForm.markAllAsTouched();
      return;
    }
    this.isSubmitting.set(true);

    // Extraemos solo los datos reales, ignorando el campo helper del edificio
    const formValues: any = { ...this.rentalForm.value };
    delete formValues.building_helper;

    formValues.property = Number(formValues.property);
    formValues.tenant = Number(formValues.tenant);

    console.log(formValues);

    const request = this.rentalId
      ? this.rentalService.updateRental(this.rentalId, formValues)
      : this.rentalService.createRental(formValues);

    request.subscribe({
      next: () => this.router.navigate(['/rentals']),
      error: (err) => {
        console.error(err);
        this.isSubmitting.set(false);
      }
    });
  }
}