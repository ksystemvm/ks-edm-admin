// src/app/features/register/models/building.model.ts

// Interfaz para el Edificio
export interface Building {
  id: number;
  is_active: boolean;
  is_default: boolean;
  building_name: string;
  building_rif: string; // El RIF o identificador
  building_address: string;
  owner: number;
  owner_details?: any; 
  currency: number;
  currency_details?: any; 
  created_at: string;
  updated_at: string;
}

// Interfaz Genérica para la Paginación de Django
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}