export type RolUsuario = 'ADMIN' | 'OPERADOR' | 'LECTURA';

export interface Usuario {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: RolUsuario;
  role_display: string;
  phone: string;
  is_active: boolean;
  is_admin: boolean;
  can_edit: boolean;
}