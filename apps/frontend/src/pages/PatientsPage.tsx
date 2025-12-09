// apps/frontend/src/pages/PatientsPage.tsx
import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import axiosInstance from '../api/axiosInstance';
import { Button } from '@monorepo/ui';

interface Patient {
    id: number;
    user: {
        first_name: string;
        last_name: string;
        email: string;
    };
    phone_number: string;
    // ... otros campos del perfil
}

const PatientsPage: React.FC = () => {
    const [patients, setPatients] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        setLoading(true);
        try {
            // El endpoint /api/patients/ lista solo usuarios con role='PATIENT'
            const response = await axiosInstance.get('patients/'); 
            setPatients(response.data);
            setError('');
        } catch (err) {
            console.error(err);
            setError('Error al cargar la lista de pacientes. Verifique los permisos.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <Layout title="Gestión de Pacientes">Cargando...</Layout>;
    if (error) return <Layout title="Gestión de Pacientes" ><p className="text-red-600">{error}</p></Layout>;

    return (
        <Layout title="Gestión de Pacientes">
            <h1 className="text-3xl font-bold text-gray-800 mb-6">Registro de Pacientes</h1>
            
            <div className="flex justify-end mb-4">
                <Button variant="primary" onClick={() => alert('Abrir modal de registro')}>
                    + Registrar Nuevo Paciente
                </Button>
            </div>

            <div className="bg-white p-6 rounded-lg shadow overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre Completo</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Teléfono</th>
                            <th className="px-6 py-3"></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {patients.map((patient) => (
                            <tr key={patient.id}>
                                <td className="px-6 py-4 whitespace-nowrap">{patient.user.first_name} {patient.user.last_name}</td>
                                <td className="px-6 py-4 whitespace-nowrap">{patient.user.email}</td>
                                <td className="px-6 py-4 whitespace-nowrap">{patient.phone_number}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <a href="#" className="text-blue-600 hover:text-blue-900">Ver Perfil</a>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Layout>
    );
};

export default PatientsPage;