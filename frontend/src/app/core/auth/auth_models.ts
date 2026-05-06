// frontend\src\app\core\auth\auth_models.ts

export interface AuthResponse {
  access: string;
  refresh: string;
}

export interface UserPayload {
  user_id: number;
  username: string;
  fullname: string;
  role: string;
  exp: number;
}