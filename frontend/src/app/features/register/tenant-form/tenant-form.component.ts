import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { TenantService } from '../services/tenant.service';
import { PersonService } from '../services/person.service';

@Component({
  selector: 'app-tenant-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './tenant-form.component.html'
})
export class TenantFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private tenantService = inject(TenantService);
  public personService = inject(PersonService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  tenantId: number | null = null;
  isSubmitting = signal(false);

  tenantForm = this.fb.group({
    // En Django, Tenant suele tener una FK a Person
    person: [null as number | null, [Validators.required]],
    // Agrega aquí otros campos de tu modelo Tenant (ej: es_estudiante, notas, etc)
    is_active: [true]
  });

  ngOnInit(): void {
    this.personService.getPersons(); // Cargamos lista de personas para el select

    const id = this.route.snapshot.params['id'];
    if (id) {
      this.tenantId = +id;
      this.tenantService.getTenantById(this.tenantId).subscribe(data => {
        this.tenantForm.patchValue(data);
      });
    }
  }

  onSubmit() {
    if (this.tenantForm.invalid) return;
    this.isSubmitting.set(true);

    const request = this.tenantId
      ? this.tenantService.updateTenant(this.tenantId, this.tenantForm.value)
      : this.tenantService.createTenant(this.tenantForm.value);

    request.subscribe({
      next: () => this.router.navigate(['/tenants']),
      error: () => this.isSubmitting.set(false)
    });
  }
}