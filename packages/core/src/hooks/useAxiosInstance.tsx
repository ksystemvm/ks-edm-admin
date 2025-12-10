// packages/core/src/hooks/useAxiosInstance.ts

import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig } from 'axios';
import { useAuth } from '../context/AuthContext';
import { getAuthData, setAuthData } from '../utils/authUtils';

interface RefreshResponse {
    token: string;
    refreshToken: string;
}

// Tipo extendido para el objeto del Request
interface OriginalRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

export const useAxiosInstance = (): AxiosInstance => {
  const { token, refreshToken, BASE_URL, BASE_APP, logout } = useAuth();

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
          const refreshUrl = `${BASE_URL}token/refresh/`;

          const response = await axios.post<RefreshResponse>(refreshUrl, {
            refresh: refreshToken
          })

          // Datos del nuevo Token
          const { token: newToken, refreshToken: newRefreshToken } = response.data;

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
import { jwtDecode } from 'jwt-decode';
import { useDataStorage } from './useDataStorage'
import type { TAxiosInstance } from '../types';

export const useAxiosInstance = ({ BASE_URL, BASE_APP, LOGIN_LOCATION }: TAxiosInstance) => {

  const axiosInstance = axios.create({
    baseURL: BASE_URL,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    }
  });

  // Interceptor para el refresco de tokens
  axiosInstance.interceptors.request.use(async req => {

    const { resetDataStorage, getDataStorage, setDataStorage } = useDataStorage(BASE_APP);
      
    const data = getDataStorage()

    if (!data) return req;
    if (data) { if (!data.access_token) return req; }

    req.headers.Authorization = `Bearer ${data.access_token}`;

    // Revisa si el token está a punto de expirar
    if (data.access_token) {
      const user: { exp: number } = jwtDecode(data.access_token);
      const isExpired = user.exp < ((Date.now() / 1000) + 60); // Expira en menos de 60 segundos
      if (!isExpired) {
        return req;
      }
    }

    // Si el token expiró, intenta refrescarlo
    if (data.refresh_token) {
      try {
        const response = await axios.post(`${BASE_URL}token/refresh/`, {
          refresh: data.refresh_token
        });
              
        const newAccessToken = response.data.access;

        setDataStorage({access_token: newAccessToken})
        req.headers.Authorization = `Bearer ${newAccessToken}`;
              
      } catch (error) {
        // Si el refresh token falla (refresh token expirado), se forza el logout
        console.error("Fallo al refrescar el token. Redirigiendo a login.");
        resetDataStorage();
        localStorage.clear();
        window.location.href = LOGIN_LOCATION; 
        return Promise.reject(error);
      }
    }
    return req;
  });

  return axiosInstance;

}
*/

/**
 * 
 * // useAxiosInstance.ts

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { useAuth } from './AuthProvider';
import { setAuthData } from './authUtils';

interface RefreshResponse {
    token: string;
    refreshToken: string;
}

// Creamos un tipo extendido para el objeto de configuración de la petición original
interface OriginalRequestConfig extends AxiosRequestConfig {
    _retry?: boolean;
}

const useAxiosInstance = (): AxiosInstance => {
    // Usamos las propiedades tipadas del useAuth
    const { token, refreshToken, BASE_URL, BASE_APP, logout } = useAuth();

    // Instancia de Axios tipada
    const axiosInstance: AxiosInstance = axios.create({
        baseURL: BASE_URL,
        headers: {
            Authorization: token ? `Bearer ${token}` : undefined,
        },
    });

    // Interceptor de respuesta para el manejo del Refresh Token
    axiosInstance.interceptors.response.use(
        (response) => response,
        async (error) => {
            // Aseguramos que la configuración original tenga la interfaz extendida
            const originalRequest = error.config as OriginalRequestConfig;
            
            // Lógica de 401 y reintento
            if (error.response?.status === 401 && !originalRequest._retry) {
                originalRequest._retry = true;

                try {
                    // Endpoint de refresh, usamos la BASE_URL dinámica
                    const refreshUrl = `${BASE_URL}token/refresh/`;

                    const response = await axios.post<RefreshResponse>(refreshUrl, {
                        refresh: refreshToken,
                    });

                    // Datos del nuevo token
                    const { token: newToken, refreshToken: newRefreshToken } = response.data;

                    // 1. Obtener la data actual de localStorage (incluyendo el user)
                    const currentAuthData = getAuthData(BASE_APP);

                    // 2. Crear la nueva data con los tokens actualizados
                    const newAuthData = {
                        ...currentAuthData,
                        token: newToken,
                        refreshToken: newRefreshToken,
                    };

                    // 3. Actualizar localStorage (y el estado del AuthProvider)
                    setAuthData(BASE_APP, newAuthData);
                    
                    // 4. Actualizar el header y reintentar la petición original
                    originalRequest.headers = originalRequest.headers ?? {}; // Asegura que el objeto exista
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
};

export default useAxiosInstance;
 */