import { Building } from './building.model';

export interface Floor {
  id: number;
  floor_name: string;
  floor_code: string;
  floor_number: number;
  building: number; // ID del edificio
  building_details?: Building; // Objeto anidado que envía Django (read_only)
}