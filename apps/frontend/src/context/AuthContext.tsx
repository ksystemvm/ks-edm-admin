// apps/frontend/src/context/AuthContext.tsx

import React, { createContext, useState, useContext, useEffect, type ReactNode } from 'react';
import axiosInstance from '../api/axiosInstance';
import { jwtDecode } from 'jwt-decode';

interface User {
    user_id: number;
    username: string;
    first_name: string;
    last_name: string;
}

interface AuthContextType {
    user: User | null;
    login: (username: string, password: string) => Promise<void>;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Proveedor del Contexto
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const isAuthenticated = !!user;

    // Función de Login
    const login = async (username: any, password: any) => {
        try {
            const response = await axiosInstance.post('token/', { username, password });
            
            const { access, refresh } = response.data;
            localStorage.setItem('access_token', access);
            localStorage.setItem('refresh_token', refresh);

            // Decodificar el token para obtener info del usuario y rol
            const decoded: { user_id: number, username: string, role?: string } = jwtDecode(access);

            // Fetch adicional para obtener el perfil completo, incluyendo el rol
            // Nota: Este paso asume que el backend tiene un endpoint como /api/profiles/me
            
            const profileResponse = await axiosInstance.get(`profiles/${decoded.user_id}/`);

            const profileData = profileResponse.data;

            console.log('data', profileResponse.data);
            
            const userData: User = { 
                user_id: decoded.user_id, 
                username: decoded.username, 
                role: profileData.role // Asegúrate de que el serializador exponga el rol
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
                    const userData: User = { 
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