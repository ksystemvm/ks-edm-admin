import { Property } from '../../register/models/property.model';
import { Tenant } from '../../register/models/tenant.model';

export interface Rental {
  id: number;
  property: number; // FK a la Propiedad
  property_details?: Property; // Objeto anidado desde Django
  tenant: number; // FK al Inquilino
  tenant_details?: Tenant; // Objeto anidado desde Django
  date_entry: string; // Formato YYYY-MM-DD
  date_discharge: string;
  created_at: string;
  updated_at: string;
}