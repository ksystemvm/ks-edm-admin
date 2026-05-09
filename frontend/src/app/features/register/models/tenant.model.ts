import { Person } from "./person.model"

export interface Tenant {
  id: number;
  is_active: boolean;
  person: number;
  person_details?: Person;
  company_name: string | null;
  company_id: string | null;
  notes: string | null; 
  created_at: string;
  updated_at: string;
}
