// ks-ui-core\src\routes\ProtectedRoute.tsx

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom'; 
import { useConfig } from '../context/ConfigContext';
import type { RoleUserType } from '../types';
import { useRole } from '../hooks/useRole';

interface Props {
  allowedRoles?: Array<RoleUserType>;
}

// const isValidRole = (role: RoleUserType, configRoles: RoleUserType[]): role is RoleUserType => {
//   return configRoles.includes(role);
// }

export const PrivateRoute: React.FC<Props> = ({ allowedRoles }) => {
  // Obtener el estado de autenticación y la ruta de login
  const { FRONTEND_PATHS, ROLES_ALLOWED } = useConfig();
  const { role, isAuthenticated } = useRole();
    
  const loginPath = FRONTEND_PATHS.find(p => p.name === "login") ?? { name: "login", path: "login/" }; 

  if (!isAuthenticated) {
    return <Navigate to={loginPath.path} replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.every(r => ROLES_ALLOWED.includes(r)) && !allowedRoles.includes(role)) return <Navigate to="/forbidden" replace />;

  // Si está autenticado y pasa la verificación de roles, renderizar el contenido
  return <Outlet />;
};
