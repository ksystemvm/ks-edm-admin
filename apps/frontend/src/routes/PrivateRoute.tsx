// apps/frontend/src/routes/PrivateRoute.tsx
import React, { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Componente para proteger las rutas
interface PrivateRouteProps {
    children: ReactNode;
    allowedRoles?: Array<'ADMIN' | 'PROFESSIONAL' | 'PATIENT'>;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ children, allowedRoles }) => {
    const { isAuthenticated, user } = useAuth();

    if (!isAuthenticated) {
        // Si no está autenticado, redirige a la página de login
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && user && !allowedRoles.includes(user.role!)) {
        // Si está autenticado pero no tiene el rol permitido (ej. paciente intentando acceder a admin)
        return <Navigate to="/unauthorized" replace />; // O a una página 403
    }

    return <>{children}</>;
};

export default PrivateRoute;