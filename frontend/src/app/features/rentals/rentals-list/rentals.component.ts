import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RentalService } from '../services/rental.service';
import { Rental } from '../models/rental.model';

@Component({
  selector: 'app-rentals',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './rentals.component.html'
})
export class RentalsComponent implements OnInit {
  public rentalService = inject(RentalService);

  ngOnInit(): void {
    this.rentalService.getRentals().subscribe();
  }

  isContractActive(rental: Rental): boolean {
    if (!rental.date_entry) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const entryDate = new Date(rental.date_entry + 'T00:00:00');
    
    if (entryDate > today) {
      return false;
    }

    if (!rental.date_discharge) {
      return true;
    }

    const dischargeDate = new Date(rental.date_discharge + 'T00:00:00');
    if (dischargeDate < today) {
      return false;
    }

    return true;   
  }

  deleteRental(id: number) {
    if (confirm('¿Estás seguro de anular/eliminar este contrato?')) {
      this.rentalService.deleteRental(id).subscribe({
        error: () => alert('Ocurrió un error al intentar eliminar el contrato.')
      });
    }
  }
  
}