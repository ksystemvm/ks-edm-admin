// packages/core/src/types/index.ts

export interface UserType {
  id: number;
  username: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  is_staff?: boolean;
  role?: string;
}

export interface TFrontendLocations {
  login?: string;
  dashboard?: string
  profile?: string
}

export interface TBackendEndpoints {
  token?: string
  profile?: string;
}

export interface TAxiosInstance {
  BASE_URL: string
  BASE_APP: string 
  LOGIN_LOCATION: string
}

// Configuración de la Aplicación
export interface AppConfig {
  BASE_URL: string;
  BASE_APP: string; // Key para localStorage (ej: 'RENTAL_APP')
  TOKEN_ENDPOINT: string;
  FRONTEND_LOGIN_PATH: string;
  FRONTEND_DASHBOARD_PATH: string;
}

// Datos de Autenticación almacenados
export interface AuthData {
  user?: UserType;
  token: string;
  refreshToken: string;
}


