// apps/frontend/src/components/Layout.tsx
import React, { type ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { Button } from '@monorepo/ui';

interface LayoutProps {
    children: ReactNode;
    title: string;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
    const { user, logout } = useAuth();
    const isAdmin = user?.role === 'ADMIN';

    // Lista de navegación basada en roles
    const navItems = [
        { name: 'Dashboard', path: '/' },
        ...(isAdmin ? [{ name: 'Pacientes', path: '/patients' }] : []),
        { name: 'Citas', path: '/appointments' },
        // ... otros módulos
    ];

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Sidebar de Navegación */}
            <div className="w-64 bg-gray-800 p-6 flex flex-col justify-between">
                <div>
                    <h1 className="text-white text-xl font-bold mb-8">System PRO</h1>
                    <nav className="space-y-2">
                        {navItems.map(item => (
                            <Link 
                                key={item.path} 
                                to={item.path} 
                                className="block p-2 text-gray-300 rounded hover:bg-gray-700 transition"
                            >
                                {item.name}
                            </Link>
                        ))}
                    </nav>
                </div>
                <div className="mt-8">
                    <p className="text-sm text-gray-400 mb-2">Bienvenido, {user?.username}</p>
                    <Button onClick={logout} variant="danger" className="w-full">
                        Cerrar Sesión
                    </Button>
                </div>
            </div>

            {/* Contenido Principal */}
            <main className="flex-1 p-8 overflow-y-auto">
                {children}
            </main>
        </div>
    );
};

export default Layout;