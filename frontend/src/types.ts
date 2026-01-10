export interface Patient {
  id: number
  first_name: string
  last_name: string
  email?: string
  phone?: string
  created_at: string
  updated_at: string
}

export type AppointmentStatus = "pending" | "confirmed" | "cancelled" | "completed"

export interface Appointment {
  id: number
  patient: number
  patient_detail?: Patient // opcional si tu API devuelve datos embebidos
  title: string
  notes?: string
  start: string // ISO string desde el backend
  end: string   // ISO string desde el backend
  status: AppointmentStatus
  created_at: string
  updated_at: string
}

export interface CalendarEvent { 
  id: number; 
  title: string; 
  start: Date; 
  end: Date; 
  resource: Appointment; 
}