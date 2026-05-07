export interface Person {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string; // Esta propiedad viene de tu modelo Django
  personal_doc_id: string;
  person_label: string;
}