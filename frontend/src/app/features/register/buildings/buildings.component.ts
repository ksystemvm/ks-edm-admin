import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BuildingService } from '../services/building.service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-buildings',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './buildings.component.html',
  styleUrls: ['./buildings.component.css']
})
export class BuildingsComponent implements OnInit {
  
  public buildingService = inject(BuildingService);

  ngOnInit(): void {
    // Solicitud de datos a Django
    this.loadBuildings();
  }

  loadBuildings() {
    // Cargando el servicio para recibir los datos en el Signal 'buildingsList'
    this.buildingService.getBuildings().subscribe();
  }

  deleteBuilding(id: number, name: string) {
    if (confirm(`¿Estás seguro de eliminar el edificio "${name}"?`)) {
      this.buildingService.deleteBuilding(id).subscribe({
        error: () => alert('No se pudo eliminar el edificio porque tiene registros asociados (pisos o propiedades).')
      });
    }
  }
}