// apps/frontend/src/routes/PrivateRoute.tsx

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom'; 
import { useAuth } from '../context/AuthContext'; 

interface PrivateRouterProps {
  // Limitar el acceso a ciertos usuarios
  allowedRoles?: string[];
}

export const PrivateRouter: React.FC<PrivateRouterProps> = ({ allowedRoles }) => {
  // Obtener el estado de autenticación y la ruta de login
  const { isAuthenticated, user, LOGIN_LOCATION } = useAuth();
    
  const frontendLoginPath = LOGIN_LOCATION; // <--- Ajusta esta ruta si es diferente en tu frontend

  if (!isAuthenticated) {
    return <Navigate to={frontendLoginPath} replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && user && user?.role && !allowedRoles.includes(user?.role)) {
    // Redirigir a una página de "Acceso Denegado" o a la página principal
    return <Navigate to="/" replace />;
  }
    
  // Si está autenticado y pasa la verificación de roles, renderizar el contenido
  return <Outlet />;
};


/*
import React, { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth'; 

// Componente para proteger las rutas
interface PrivateRouteProps {
    children: ReactNode;
}

export const PrivateRoute: React.FC<PrivateRouteProps> = ({ children }) => {
    const { isAuthenticated } = useAuth();

    if (!isAuthenticated) {
        // Si no está autenticado, redirige a la página de login
        return <Navigate to="/login" replace />;
    }

    // if (allowedRoles && user && !allowedRoles.includes(user.role!)) {
    //     // Si está autenticado pero no tiene el rol permitido (ej. paciente intentando acceder a admin)
    //     return <Navigate to="/unauthorized" replace />; // O a una página 403
    // }

    return <>{children}</>;
};

*/