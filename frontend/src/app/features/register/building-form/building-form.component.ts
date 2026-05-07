import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BuildingService } from '../services/building.service';
import { PersonService } from '../services/person.service';
import { CurrencyService } from '../services/currency.service';

@Component({
  selector: 'app-building-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './building-form.component.html'
})
export class BuildingFormComponent implements OnInit{
  private fb = inject(FormBuilder);
  private buildingService = inject(BuildingService);
  public personService = inject(PersonService);    
  public currencyService = inject(CurrencyService); 
  private router = inject(ActivatedRoute);
  buildingId: number | null = null;

  isSubmitting = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  // Definimos la estructura y validaciones del formulario
  buildingForm = this.fb.group({
    building_name: ['', [Validators.required, Validators.maxLength(100)]],
    building_id: ['', [Validators.required, Validators.maxLength(50)]], // RIF o Código
    building_address: ['', [Validators.required]],
    is_active: [true],
    owner: [null, [Validators.required]], // ID del Propietario (Person)
    currency: [null, [Validators.required]] // ID de la Moneda (Currency)
  });

  loadBuildingData(id: number) {
    this.buildingService.getBuildingById(id).subscribe(data => {
      this.buildingForm.patchValue(data);
    });
  }


  ngOnInit(): void {
    this.personService.getPersons();
    this.currencyService.getCurrencies();

    const id = this.router.snapshot.params['id'];
    if (id) {
      this.buildingId = +id;
      this.loa
    }

  }

  onSubmit() {
    if (this.buildingForm.invalid) {
      this.buildingForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.buildingService.createBuilding(this.buildingForm.value).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.router.navigate(['/buildings']);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMessage.set('Ocurrió un error al guardar el edificio. Verifica los datos.');
        console.error(err);
      }
    });
  }

}