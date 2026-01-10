// frontend\src\core\types.ts

export const APP_ROLES = ["ADMIN", "MANAGER", "STAFF", "USER", "OWNER", "AUDITOR", "PROFESSIONAL"] as const;

export type RoleUserType = typeof APP_ROLES[number];

export interface TUser {
  id: number;
  username: string;
  email: string;
  role: RoleUserType;
  is_staff: boolean;
  first_name?: string;
  last_name?: string;
  phone?: string;
  fullname?: string;
}

export interface TLoginPayload {
  username: string;
  password: string;
}

export interface TTokenPayLoad {
  access: string,
  refresh: string,
}

