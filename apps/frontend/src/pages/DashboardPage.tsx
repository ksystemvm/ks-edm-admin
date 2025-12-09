// apps/frontend/src/pages/DashboardPage.tsx
import React from 'react';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout'; // Usaremos un Layout compartido
import CalendarComponent from '../components/CalendarComponent'; // Componente futuro

const DashboardPage: React.FC = () => {
    const { user } = useAuth();
    const roleText = user?.role === 'ADMIN' ? 'Administrador' : 'Profesional';

    return (
        <Layout title="Dashboard Principal">
            <h1 className="text-3xl font-bold text-gray-800">
                Bienvenido, {user?.username} ({roleText})
            </h1>
            <p className="mt-2 text-gray-600">
                Vista general de citas, pacientes y tareas administrativas.
            </p>

            <div className="grid grid-cols-1 gap-6 mt-8 md:grid-cols-3">
                {/* Tarjetas de Resumen Rápido (ej. Citas Pendientes) */}
                <Card title="Citas Hoy" value="12" color="blue" />
                <Card title="Pacientes Registrados" value="250" color="green" />
                <Card title="Tareas Pendientes" value="3" color="yellow" />
            </div>

            <div className="mt-10 bg-white p-6 rounded-lg shadow">
                <h3 className="text-xl font-semibold mb-4 border-b pb-2">Calendario de Citas</h3>
                {/* Aquí integramos el componente de calendario que construiremos después */}
                <CalendarComponent /> 
            </div>
        </Layout>
    );
};

// Componente simple de Tarjeta (debería estar en packages/ui para reutilización)
const Card: React.FC<{ title: string, value: string, color: string }> = ({ title, value, color }) => (
    <div className={`p-5 bg-white rounded-lg shadow border-l-4 border-${color}-500`}>
        <p className="text-sm font-medium text-gray-500 truncate">{title}</p>
        <p className="mt-1 text-3xl font-semibold text-gray-900">{value}</p>
    </div>
);

export default DashboardPage;