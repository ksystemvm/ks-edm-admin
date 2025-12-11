// packages/core/src/hooks/useAxiosInstance.ts

import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig } from 'axios';
import { useAuth } from '../context/AuthContext';
import { getAuthData, setAuthData } from '../utils/authUtils';

interface RefreshResponse {
    access: string;
    refresh?: string;
}

// Tipo extendido para el objeto del Request
interface OriginalRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

export const useAxiosInstance = (): AxiosInstance => {
  const { token, refreshToken, BASE_URL, BASE_APP, TOKEN_ENDPOINT, logout } = useAuth();

  const axiosInstance: AxiosInstance = axios.create({
    baseURL: BASE_URL,
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
      "Content-Type": 'application/json',
      "Accept": 'application/json',
    }
  })

  // Interceptor de respuesta para el manejo del Refresh Token
  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as OriginalRequestConfig;

      // Lógica de respuesta 401 y reintento
      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        try {
          // Endpoint para el Refresh Token
          const refreshUrl = `${BASE_URL}${TOKEN_ENDPOINT}refresh/`;

          const response = await axios.post<RefreshResponse>(refreshUrl, {
            refresh: refreshToken
          })

          // Datos del nuevo Token
          const newToken = response.data.access; 
                    const newRefreshToken = response.data.refresh;

          // Obtener los datos actuales de localStorage
          const currentAuthData = getAuthData(BASE_APP);

          // Crear los datos con los nuevos Tokens
          const newAuthData = {
            ...currentAuthData,
            token: newToken,
            refreshToken: newRefreshToken
          }

          // Actualizar localStorage y el estado del AuthProvider
          setAuthData(BASE_APP, newAuthData);

          // Actualizar el header y reintentar la petición original
          originalRequest.headers = originalRequest.headers ?? {}; // Asegurar que el objeto exista
          originalRequest.headers['Authorization'] = `Bearer ${newToken}`;

          // Reintentamos la petición original
          return axiosInstance(originalRequest);

        } catch (refreshError) {
          // Si falla el refresh token, cerrar sesión
          logout();
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    }
  );

  return axiosInstance;
}

/*

// useAxiosInstance.ts (Interceptor)

const useAxiosInstance = (): AxiosInstance => {
    // ... (otras variables y configuración)

    axiosInstance.interceptors.response.use(
        (response) => response,
        async (error) => {
            const originalRequest = error.config as OriginalRequestConfig;

            if (error.response?.status === 401 && !originalRequest._retry) {
                originalRequest._retry = true;

                try {
                    const refreshUrl = `${BASE_URL}token/refresh/`;

                    // 1. Petición tipada
                    const response = await axios.post<RefreshResponse>(refreshUrl, {
                        refresh: refreshToken, 
                    });

                    // 2. 💡 ACCESO CORREGIDO: Usamos response.data.access
                    const newToken = response.data.access; 
                    
                    // Usamos el nuevo refresh token si Simple JWT lo devolvió (rotación)
                    const newRefreshToken = response.data.refresh || refreshToken; 
                    
                    // 3. Obtener la data actual (incluyendo el user)
                    const currentAuthData = getAuthData(BASE_APP);
                    
                    // 4. Crear la nueva data con los tokens actualizados
                    const newAuthData = {
                        ...currentAuthData,
                        token: newToken,         // <-- Guardar 'access' como 'token' en el estado de la aplicación
                        refreshToken: newRefreshToken, // <-- Usar el refresh nuevo o el anterior
                    };

                    // 5. Actualizar localStorage y reintentar
                    setAuthData(BASE_APP, newAuthData as AuthData); 
                    
                    originalRequest.headers = originalRequest.headers ?? {}; 
                    originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
                    
                    return axiosInstance(originalRequest);

                } catch (refreshError) {
                    logout();
                    return Promise.reject(refreshError);
                }
            }
            return Promise.reject(error);
        }
    );

    return axiosInstance;
};

*/