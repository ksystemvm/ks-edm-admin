// packages/core/src/types/index.ts

export interface UserType {
  user_id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  is_staff: boolean;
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
  LOGIN_LOCATION: string;
}

// Datos de Autenticación almacenados
export interface AuthData {
  user?: UserType;
  token: string;
  refreshToken: string;
}

// Contexto de Autenticación
export interface AuthContextType extends AppConfig {
    user: AuthData['user'];
    token: AuthData['token'];
    refreshToken: AuthData['refreshToken'];
    isAuthenticated: boolean;
    
    // Funciones
    login: (data: AuthData) => void;
    logout: () => void;
}
