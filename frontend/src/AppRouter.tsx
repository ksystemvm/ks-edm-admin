import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { useRole } from './core/hooks/useRole';
import { PrivateRoute } from './core/routes/PrivateRoute';
import { HomeView } from './views/HomeView';
import { LoginView } from './views/LoginView';

export const AppRouter: React.FC = () => {
  const { setAllRoles, setAdminRoles } = useRole();
  return (
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/" element={<HomeView/>} />
        <Route path="/login" element={<LoginView />} />
                {/* <Route path="/users" element={<UsersPage />} /> */}

                {/* --- Rutas Protegidas --- */}
                {/* 1. Usamos <PrivateRouter /> como el elemento padre.
                  2. Las rutas anidadas son las que se renderizarán en el <Outlet /> si el acceso es permitido.
                */}
        <Route element={<PrivateRoute allowedRoles={setAllRoles()} />}>
            {/* Ruta protegida simple: accesible si está autenticado */}
            {/* <Route path="/dashboard" element={<DashboardPage />} /> */}
        </Route>

        {/* --- Rutas Protegidas por Rol --- */}
        <Route element={<PrivateRoute allowedRoles={setAdminRoles()} />}>
            {/* Ruta protegida solo para usuarios con rol ADMIN u OWNER */}
            {/* <Route path="/admin" element={<AdminPage />} /> */}
        </Route>
                
                {/* Ruta 404 */}
        <Route path="*" element={<div>404 Not Found</div>} />
      </Routes>
  );
};
