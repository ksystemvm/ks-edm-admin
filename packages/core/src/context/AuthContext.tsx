// packages/core/src/context/AuthContext.tsx

import React, { useState, useContext, createContext, type ReactNode } from 'react'
import { useAppContext } from './AppContext';
import { getAuthData, setAuthData, clearAuthData } from '../utils/authUtils';
import type { AuthData, AppConfig } from '../types'

// Propiedades del Contexto de Autenticación
export interface AuthContextType extends AppConfig {
    user: AuthData['user'];
    token: AuthData['token'];
    refreshToken: AuthData['refreshToken'];
    isAuthenticated: boolean;
    
    // Funciones
    login: (data: AuthData) => void;
    logout: () => void;
}

// Inicialización del Contexto de Autenticación
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Hook para usar la autenticación
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
      throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};

// Propiedad del proveedor de autenticación
interface AuthProviderProps {
    children: ReactNode;
}

// Proveedor de autenticación
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // Obtener la configuración de la AppContext
  const { BASE_URL, BASE_APP, TOKEN_ENDPOINT, FRONTEND_LOGIN_PATH, FRONTEND_DASHBOARD_PATH } = useAppContext();

  // Estado inicial de autenticación
  const [auth, setAuth] = useState<AuthData>(() => getAuthData(BASE_APP));

  // Aplicando autenticación
  const login = (userData: AuthData) => {
    setAuth(userData);
    setAuthData(BASE_APP, userData);
  }

  const logout = () => {
    setAuth({ token: '', refreshToken: '' });
    clearAuthData(BASE_APP);
  }

  // Contexto de Autenticación
  const value: AuthContextType = {
    user: auth.user,
    token: auth.token,
    refreshToken: auth.refreshToken,
    isAuthenticated: !!auth.token,
    login,
    logout,

    // Propiedades heredadas para la configuración de la aplicación
    BASE_URL,
    BASE_APP,
    TOKEN_ENDPOINT,
    FRONTEND_LOGIN_PATH,
    FRONTEND_DASHBOARD_PATH
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )

}

/*
import React, { useState, useEffect, useContext, createContext, type ReactNode } from 'react';
import { jwtDecode } from 'jwt-decode';
import { useAppContext } from './AppContext';
import type { AuthContextType, AppConfig } from '../types';

// Inicialización del Contexto de Autenticación
export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Hook para usar la autenticación
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
      throw new Error('useAuth debe ser usado dentro de un AuthProvider');
  }
  return context;
};


// Proveedor del Contexto
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const { } = useAppContext()

  const [user, setUser] = useState<TUser | null>(null);
  const isAuthenticated = !!user;
  const axiosInstance = useAxiosInstance(BASE_URL, BASE_APP, frontend_locations?.login ? frontend_locations.login : "");
  const { setDataStorage, getDataStorage } = useDataStorage(BASE_APP)

  // Función de Login
  const login = async (username: any, password: any) => {
    try {
      const response = await axiosInstance.post(
        backend_endpoints?.token ? backend_endpoints.token : 'token/', 
        { username, password }
      );
            
      const { access, refresh } = response.data;
      setDataStorage({
        access_token: access,
        refresh_token: refresh
      })

      // Decodificar el token para obtener info del usuario y rol
      const decoded: TUser = jwtDecode(access);

      // Fetch adicional para obtener el perfil completo, incluyendo el rol
            
      // const profileResponse = await axiosInstance.get(`${PROFILE_ENDPOINT}${decoded.user_id}/`);
      // const profileData = profileResponse.data;

      // console.log('data', profileResponse.data);
            
      const userData: TUser = { 
        user_id: decoded.user_id, 
        username: decoded.username, 
        first_name: decoded.first_name,
        last_name: decoded.last_name,
        email: decoded.email,
        is_staff: decoded.is_staff
      };

      setUser(userData);
            
    } catch (error) {
      console.error('Login fallido:', error);
      throw new Error('Credenciales inválidas o error de conexión.');
    }
  };

  // Función de Logout
  const logout = () => {
    localStorage.clear();
    setUser(null);
    window.location.href = frontend_locations?.login ? frontend_locations.login : '/login';
  };

  // Cargar usuario al inicio (si hay token)
  useEffect(() => {
    const accessToken = getDataStorage()?.access_token;
    if (accessToken) {
      try {
        const decoded: TUser = jwtDecode(accessToken);
                
        // Si el token es válido, busca el perfil
        axiosInstance.get(`${backend_endpoints.profile}${decoded.user_id}/`).then(() => {
          const userData: TUser = { 
            user_id: decoded.user_id, 
            username: decoded.username, 
            first_name: decoded.first_name,
            last_name: decoded.last_name,
            email: decoded.email,
            is_staff: decoded.is_staff
          };
          setUser(userData);
        }).catch(() => {
          logout(); // Fallo al cargar perfil -> logout
        });
      } catch (e) {
        logout(); // Token inválido -> logout
      }
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
};

*/


/**
 * 
 * // AuthProvider.tsx
import React, { useState, useContext, createContext, ReactNode } from 'react';
import { useAppContext, AppConfig } from './AppContext'; // Importamos la configuración del AppContext
import { AuthData, AuthContextType } from './types';
import { getAuthData, setAuthData, clearAuthData } from './authUtils'; // Las funciones de utilidades

// Inicialización del Contexto de Autenticación con un valor por defecto (fíjate en el as AuthContextType)
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Hook tipado para usar la autenticación
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth debe ser usado dentro de un AuthProvider');
    }
    return context;
};

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    // Obtener la configuración de la AppContext (ya tipada)
    const { BASE_URL, BASE_APP, LOGIN_ENDPOINT } = useAppContext();

    // Estado inicial de autenticación
    const [auth, setAuth] = useState<AuthData>(() => getAuthData(BASE_APP));

    // Funciones
    const login = (userData: AuthData) => {
        setAuth(userData);
        setAuthData(BASE_APP, userData);
    };

    const logout = () => {
        setAuth({ token: '', refreshToken: '' }); // Limpia el estado
        clearAuthData(BASE_APP); // Limpia localStorage
    };

    // Objeto de valor del contexto
    const value: AuthContextType = {
        user: auth.user,
        token: auth.token,
        refreshToken: auth.refreshToken,
        isAuthenticated: !!auth.token,
        login,
        logout,
        
        // Propiedades de la configuración de la aplicación heredadas
        BASE_URL,
        BASE_APP,
        LOGIN_ENDPOINT,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
 * 
 */