// apps\frontend\src\types\modelsRegister.ts

type PERSON_CHOICE = "OWNER" | "CUSTOMER" | "WORKER" | "ADMINISTRATOR";

export interface Country {
  id: string | number;
  name: string;
  code: string;
}

export interface State {
  id: string | number;
  name: string;
  country: Country;
}

export interface Person {
  id: string | number;
  is_active: boolean;
  type: PERSON_CHOICE;
  first_name: string;
}