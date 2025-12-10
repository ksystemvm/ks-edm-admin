// apps/frontend/src/types/index.ts

import type { TFrontendLocations } from "@monorepo/core";

// Tipos extendidos del Tipo Rutas frontend
export interface TFrontendLocationsExtends extends TFrontendLocations {
  customer?: string
}

// Tipos para la cita (alineados con el backend de Django)
export interface AppointmentData {
    id: number;
    date_time: string; // ISO string de Django
    status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'; // Se obtiene de la DB
    status_display: string;
    specialty: string;
    notes: string;
    
    // IDs de las relaciones FK
    patient: number; 
    professional: number; 
    
    // Información detallada de las relaciones (siempre y cuando el Serializer las incluya)
    patient_info: { user: { first_name: string, last_name: string } };
    professional_info: { user: { first_name: string, last_name: string } }; 
}