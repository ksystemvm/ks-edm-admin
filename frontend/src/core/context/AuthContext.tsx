// src/context/AuthContext.tsx

import React, { useContext, useEffect, createContext, type ReactNode } from 'react'
import { useStorageAuth } from '../storage/useStorageAuth';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useApi } from '../hooks/useApi';
import { useConfig } from './ConfigContext';
import type { TUser, TTokenPayLoad, TLoginPayload } from '../types'

// Propiedades del Contexto de Autenticación
export interface AuthContextType {
  user: TUser | null;
  login: (loginPayload: TLoginPayload) => Promise<TUser>;
  logout: () => void;
  isLoading: boolean;
  isAuthenticated: boolean;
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
  const { getToken, setToken, delToken, setUserData, delUserData } = useStorageAuth();
  const { DEFAULT_PATHS } = useConfig();

  const api = useApi();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!getToken()) {
      queryClient.removeQueries({ queryKey: ["me"] });
    }
  }, [getToken, queryClient]);
  

  const { data: user, isPending, isError } = useQuery<TUser>({
    queryKey: ["me"],
    queryFn: () => api.get<TUser>(DEFAULT_PATHS.me),
    enabled: !!getToken(),
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: async (loginPayLoad: TLoginPayload) => {
      console.log('LoginMutation');
      const authData = await api.post<TTokenPayLoad>(DEFAULT_PATHS.token, loginPayLoad)
      console.log('token: ', authData);
      if (authData) setToken(authData);

      // console.log('token: ', getToken());
      const me = await api.get<TUser>(DEFAULT_PATHS.me);
      setUserData(me)
      console.log('me: ',me);
      queryClient.setQueryData(["me"], me);
      return me
    }
  })

  const logout = () => {
    delToken();
    delUserData();
    queryClient.removeQueries({ queryKey: ["me"] });
    queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  const isAuthenticated = Boolean(getToken() && user && !isError);

  console.log("isAuthenticated: ", isAuthenticated);
  
  const value: AuthContextType = {
    user: user ?? null,
    isAuthenticated: isAuthenticated,
    login: loginMutation.mutateAsync,
    isLoading: loginMutation.isPending,
    logout: logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )

}

