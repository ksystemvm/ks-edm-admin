import { Building } from './building.model';
import { Floor } from './floor.model';

// Extraemos la interfaz de Price ya que viene anidada en Property
export interface Price {
  id: number;
  type: 'RENT' | 'MAINTENANCE' | 'SECURITY' | 'LATE_PAYMENT' | 'OTHER';
  price: string; // Los DecimalField de Django llegan como string en JSON para evitar pérdida de precisión
  updated_at: string;
}

export interface Property {
  id: number;
  building: number;
  building_details?: Building;
  floor: number;
  floor_details?: Floor;
  property_type: 'LOCAL' | 'OFFICE' | 'STAND';
  property_number: string;
  property_state: 'AVAILABLE' | 'OCCUPIED' | 'UNAVAILABLE' | 'MAINTENANCE';
  is_occupied: boolean; // ReadOnly property de Django
  prices?: Price[];
  property_label: string;
}