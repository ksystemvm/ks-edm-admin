// apps/frontend/src/context/AuthContext.tsx

import React, { createContext, useState, useContext, useEffect, type ReactNode } from 'react';
import useAxiosInstance from '../hooks/useAxiosInstance';
import useDataStorage from '../hooks/useDataStorage';
import { jwtDecode } from 'jwt-decode';

interface TUser {
  user_id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
}

interface AuthContextType {
  user: TUser | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Proveedor del Contexto
export const AuthProvider: React.FC<{ 
  children: ReactNode, 
  BASE_URL: string, 
  BASE_APP: string, 
  LOGIN_LOCATION: string,
  PROFILE_ENDPOINT: string,
}> = ({ children, BASE_URL, BASE_APP, LOGIN_LOCATION, PROFILE_ENDPOINT = "profile/" }) => {
  const [user, setUser] = useState<TUser | null>(null);
  const isAuthenticated = !!user;
  const axiosInstance = useAxiosInstance(BASE_URL, BASE_APP, LOGIN_LOCATION);
  const { setDataStorage } = useDataStorage(BASE_APP)

  // Función de Login
  const login = async (username: any, password: any) => {
    try {
      const response = await axiosInstance.post('token/', { username, password });
            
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
        window.location.href = '/login';
    };

    // Cargar usuario al inicio (si hay token)
    useEffect(() => {
        const accessToken = localStorage.getItem('access_token');
        if (accessToken) {
            try {
                const decoded: { user_id: number, username: string } = jwtDecode(accessToken);
                
                // Si el token es válido, busca el perfil
                axiosInstance.get(`profiles/${decoded.user_id}/`).then(profileResponse => {
                    const profileData = profileResponse.data;
                    const userData: TUser = { 
                        user_id: decoded.user_id, 
                        username: decoded.username, 
                        role: profileData.role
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

// Hook personalizado
export const useAuth = () => {
    const context = useContext(AuthContext);
    console.log(context);
    
    if (context === undefined) {
        throw new Error('useAuth debe usarse dentro de un AuthProvider');
    }
    return context;
};