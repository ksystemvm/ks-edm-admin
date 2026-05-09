import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { BuildingService } from '../services/building.service';
import { FloorService } from '../services/floor.service';
import { PropertyService } from '../services/property.service';
import { PriceService } from '../services/price.service';
import { Property } from '../models/property.model';
import { Building } from '../models/building.model';

@Component({
  selector: 'app-building-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  templateUrl: './building-detail.component.html'
})
export class BuildingDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private fb = inject(FormBuilder);
  private buildingService = inject(BuildingService);
  public floorService = inject(FloorService);
  public propertyService = inject(PropertyService);
  public priceService = inject(PriceService);

  buildingId!: number;
  buildingData = signal<Building | null>(null);

  isFloorModalOpen = signal<boolean>(false);
  isSubmittingFloor = signal<boolean>(false);

  isPropertyModalOpen = signal<boolean>(false);
  isSubmittingProperty = signal<boolean>(false);

  isPriceModalOpen = signal<boolean>(false);
  isSubmittingPrice = signal<boolean>(false);
  selectedProperty = signal<Property | null>(null);

  floorForm = this.fb.group({
    floor_name: ['', [Validators.required, Validators.maxLength(50)]],
    floor_code: ['', [Validators.required, Validators.maxLength(10)]],
    floor_number: [this.fb.control<number | null>(null), [Validators.required]],
    building: [0] 
  });

  propertyForm = this.fb.group({
    property_type: ['LOCAL', [Validators.required]], 
    property_number: ['', [Validators.required, Validators.maxLength(20)]],
    property_state: ['AVAILABLE', [Validators.required]], 
    floor: [this.fb.control<number | null>(null), [Validators.required]],
    building: [0] 
  });

  priceForm = this.fb.group({
    type: ['RENT', [Validators.required]],
    price: ['', [Validators.required, Validators.min(0)]],
    property: [this.fb.control<number | null>(null), [Validators.required]] // ID de la propiedad
  });

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.buildingId = +id;
      this.loadDashboardData();
    }
  }

  loadDashboardData() {
    this.buildingService.getBuildingById(this.buildingId).subscribe(data => {
      this.buildingData.set(data);
    });
    this.floorService.getFloors(this.buildingId).subscribe();
    this.propertyService.getProperties({ floor__building: this.buildingId }).subscribe();
  }

  openFloorModal() {
    this.floorForm.reset({ building: this.buildingId });
    this.isFloorModalOpen.set(true);
  }

  closeFloorModal() {
    this.isFloorModalOpen.set(false);
  }

  saveFloor() {
    if (this.floorForm.invalid) {
      this.floorForm.markAllAsTouched();
      return;
    }

    this.isSubmittingFloor.set(true);

    this.floorService.createFloor(this.floorForm.value).subscribe({
      next: () => {
        this.isSubmittingFloor.set(false);
        this.closeFloorModal(); // Cerramos el modal
        this.floorService.getFloors(this.buildingId).subscribe(); // Refrescamos la tabla
      },
      error: (err) => {
        this.isSubmittingFloor.set(false);
        console.error('Error al guardar el piso', err);
        alert('Ocurrió un error al guardar. Verifica los datos.');
      }
    });
  }

  openPropertyModal() {
    this.propertyForm.reset({ 
      property_type: 'LOCAL',
      property_state: 'AVAILABLE',
      building: this.buildingId 
    });
    this.isPropertyModalOpen.set(true);
  }

  closePropertyModal() {
    this.isPropertyModalOpen.set(false);
  }

  saveProperty() {
    if (this.propertyForm.invalid) {
      this.propertyForm.markAllAsTouched();
      return;
    }

    this.isSubmittingProperty.set(true);

    this.propertyService.createProperty(this.propertyForm.value).subscribe({
      next: () => {
        this.isSubmittingProperty.set(false);
        this.closePropertyModal();
        // Refrescamos la tabla de propiedades
        this.propertyService.getProperties({ floor__building: this.buildingId }).subscribe();
      },
      error: (err) => {
        this.isSubmittingProperty.set(false);
        console.error('Error al guardar la propiedad', err);
        alert('Ocurrió un error al guardar. Verifica los datos.');
      }
    });
  }


  openPriceModal(property: Property) {
    this.selectedProperty.set(property);
    this.priceForm.reset({
      type: 'RENT',
      property: property.id // Pre-cargamos el ID de la propiedad seleccionada
    });
    this.isPriceModalOpen.set(true);
  }

  closePriceModal() {
    this.isPriceModalOpen.set(false);
    this.selectedProperty.set(null);
  }

  savePrice() {
    if (this.priceForm.invalid) return;
    this.isSubmittingPrice.set(true);

    this.priceService.createPrice(this.priceForm.value).subscribe({
      next: () => {
        this.isSubmittingPrice.set(false);
        // Volvemos a descargar las propiedades para que se actualice la lista de precios anidada
        this.propertyService.getProperties({ floor__building: this.buildingId }).subscribe(() => {
          // Actualizamos la propiedad seleccionada en el modal para que se vea el nuevo precio al instante
          const updatedProps = this.propertyService.propertiesList();
          const updatedCurrentProp = updatedProps.find(p => p.id === this.selectedProperty()?.id);
          if (updatedCurrentProp) this.selectedProperty.set(updatedCurrentProp);
          
          this.priceForm.get('price')?.reset(); // Limpiamos solo el monto
        });
      },
      error: (err) => {
        this.isSubmittingPrice.set(false);
        console.error('Error al guardar precio', err);
      }
    });
  }

  deletePrice(priceId: number) {
    if(confirm('¿Eliminar este cargo de la propiedad?')) {
      this.priceService.deletePrice(priceId).subscribe(() => {
        // Refrescamos la lista de propiedades igual que al guardar
        this.propertyService.getProperties({ floor__building: this.buildingId }).subscribe(() => {
          const updatedProps = this.propertyService.propertiesList();
          const updatedCurrentProp = updatedProps.find(p => p.id === this.selectedProperty()?.id);
          if (updatedCurrentProp) this.selectedProperty.set(updatedCurrentProp);
        });
      });
    }
  }

}