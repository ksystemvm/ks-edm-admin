import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { PrivateRouter } from '../../../packages/core/src/routes/PrivateRouter'

// Componentes de ejemplo
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import DashboardPage from './pages/DashboardPage';
// import AdminPage from './pages/AdminPage';
// import UsersPage from './pages/UsersPage';

const AppRouter: React.FC = () => {
  return (
      <Routes>
        {/* Rutas Públicas */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
                {/* <Route path="/users" element={<UsersPage />} /> */}

                {/* --- Rutas Protegidas --- */}
                {/* 1. Usamos <PrivateRouter /> como el elemento padre.
                  2. Las rutas anidadas son las que se renderizarán en el <Outlet /> si el acceso es permitido.
                */}
        <Route element={<PrivateRouter />}>
            {/* Ruta protegida simple: accesible si está autenticado */}
            <Route path="/dashboard" element={<DashboardPage />} />
        </Route>

                {/* --- Rutas Protegidas por Rol --- */}
                <Route element={<PrivateRouter allowedRoles={['ADMIN', 'OWNER']} />}>
                    {/* Ruta protegida solo para usuarios con rol ADMIN u OWNER */}
                    {/* <Route path="/admin" element={<AdminPage />} /> */}
                </Route>
                
                {/* Ruta 404 */}
        <Route path="*" element={<div>404 Not Found</div>} />
      </Routes>
  );
};

export default AppRouter;