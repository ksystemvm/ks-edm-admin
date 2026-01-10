// frontend/src/core/hooks/useApi.ts

import axios from "axios";
import type { AxiosRequestConfig } from "axios";
import { useConfig } from "../context/ConfigContext";
import { useStorageAuth } from "../storage/useStorageAuth";
import type { TTokenPayLoad } from "../types";

// Tipo extendido para el objeto del Request
interface OriginalRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

export const useApi = () => {
  const { BASE_URL, DEFAULT_PATHS, frontendPath } = useConfig();
  const { getToken, setToken, delToken, delUserData } = useStorageAuth();
  
  const instance = axios.create({
    baseURL: BASE_URL,
    withCredentials: true,
  });

  instance.interceptors.request.use((config) => {
    const token = getToken()?.access;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      config.headers["Content-Type"] = 'application/json';
      config.headers.Accept = 'application/json';
    }
    return config;
  })

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config as OriginalRequestConfig;

      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;
        const refresh = getToken()?.refresh;
        if (refresh) {
          try {
            const res = await axios.post<TTokenPayLoad>(DEFAULT_PATHS.refresh, { refresh });
            const newToken = res.data.access;
            setToken(res.data);
            originalRequest.headers = originalRequest.headers ?? {};
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return instance(originalRequest);
          } catch (refreshError) {
            delToken();
            delUserData();
            window.location.href = frontendPath('login')
          }
        }
      }
      
      return Promise.reject(error);
    }
  )

  return {
    get: async <T = any>(url: string) => {
      const res = await instance.get<T>(url);
      return res.data;
    },
    post: async <T = any>(url: string, body: any) => {
      const res = await instance.post<T>(url, body);
      return res.data;
    },
    put: async <T = any>(url: string, body: any) => {
      const res = await instance.put<T>(url, body);
      return res.data;
    },
    del: async <T = void>(url: string) => {
      const res = await instance.delete<T>(url);
      return res.data;
    },
    instance: () => {return instance}
  };
};