// apps/frontend/src/components/AppointmentModal.tsx
import React, { useState, useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import { Button } from '@monorepo/ui';
import moment from 'moment';
import type { AppointmentData } from '../types';

// Tipos básicos para listas de selección
interface SelectOption {
    id: number;
    name: string;
}

// Tipos para el estado del formulario (simplified)
interface FormAppointment {
    date: string;
    time: string;
    patientId: number;
    professionalId: number;
    specialty: string;
    status: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
    notes: string;
}

// Interfaz para las props del Modal
interface ModalProps {
    appointment: AppointmentData | null; // Cita seleccionada, null para nueva
    onClose: () => void;
    onSave: () => void;
}

const AppointmentModal: React.FC<ModalProps> = ({ appointment, onClose, onSave }) => {
    const isEditing = !!appointment && appointment.id !== 0;
    
    // Estado inicial del formulario
    const [formData, setFormData] = useState<FormAppointment>({
        date: isEditing ? moment(appointment.date_time).format('YYYY-MM-DD') : moment().format('YYYY-MM-DD'),
        time: isEditing ? moment(appointment.date_time).format('HH:mm') : moment().format('10:00'),
        patientId: isEditing ? appointment.patient : 0,
        professionalId: isEditing ? appointment.professional : 0,
        specialty: isEditing ? appointment.specialty : '',
        status: isEditing ? appointment.status.toUpperCase() as FormAppointment['status'] : 'PENDING',
        notes: isEditing ? appointment.notes || '' : '',
    });

    const [patients, setPatients] = useState<SelectOption[]>([]);
    const [professionals, setProfessionals] = useState<SelectOption[]>([]);
    const [loading, setLoading] = useState(false);

    // 🎣 Obtener listas de profesionales y pacientes para los dropdowns
    useEffect(() => {
        const fetchDependencies = async () => {
            try {
                // Endpoint para pacientes (solo rol PATIENT)
                const patientRes = await axiosInstance.get('patients/'); 
                setPatients(patientRes.data.map((p: any) => ({ id: p.id, name: `${p.user.first_name} ${p.user.last_name}` })));
                
                // Endpoint para profesionales (necesitas crear este ViewSet, similar a PatientViewSet pero filtrando 'PROFESSIONAL')
                // Por ahora, usamos el endpoint de profiles y filtramos en el frontend (idealmente, crea un ProfessionalViewSet)
                const professionalRes = await axiosInstance.get('profiles/'); 
                setProfessionals(professionalRes.data
                    .filter((p: any) => p.role === 'PROFESSIONAL')
                    .map((p: any) => ({ id: p.id, name: `${p.user.first_name} ${p.user.last_name}` }))
                );
            } catch (e) {
                console.error("Error al cargar dependencias:", e);
            }
        };
        fetchDependencies();
    }, []);

    // 💾 Manejar Guardar (Crear/Actualizar)
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        
        const dateTimeISO = moment(`${formData.date} ${formData.time}`).toISOString();
        
        const payload = {
            date_time: dateTimeISO,
            patient: formData.patientId,
            professional: formData.professionalId,
            specialty: formData.specialty,
            status: formData.status,
            notes: formData.notes,
        };

        try {
            if (isEditing) {
                // ✏️ UPDATE (PATCH/PUT)
                await axiosInstance.patch(`appointments/${appointment!.id}/`, payload);
            } else {
                // ➕ CREATE (POST)
                await axiosInstance.post('appointments/', payload);
            }
            onSave(); // Refrescar calendario y cerrar
        } catch (error) {
            console.error('Error al guardar cita:', error);
            // Manejo de errores de validación del backend
        } finally {
            setLoading(false);
        }
    };

    // 🗑️ Manejar Eliminación (Solo para ADMIN)
    const handleDelete = async () => {
        if (!isEditing || !window.confirm('¿Está seguro de eliminar esta cita?')) return;
        setLoading(true);
        try {
            await axiosInstance.delete(`appointments/${appointment!.id}/`);
            onSave(); // Refrescar calendario y cerrar
        } catch (error) {
            console.error('Error al eliminar cita:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-gray-600 bg-opacity-50">
            <div className="flex items-center justify-center min-h-screen">
                <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-lg">
                    <h3 className="text-xl font-bold mb-4 border-b pb-2">
                        {isEditing ? 'Editar Cita' : 'Crear Nueva Cita'}
                    </h3>
                    
                    <form onSubmit={handleSave} className="space-y-4">
                        {/* Paciente */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Paciente</label>
                            <select 
                                value={formData.patientId} 
                                onChange={(e) => setFormData({...formData, patientId: Number(e.target.value)})}
                                required
                                className="w-full mt-1 p-2 border rounded-md"
                            >
                                <option value={0}>Seleccione Paciente</option>
                                {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                        </div>
                        
                        {/* Profesional */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Profesional</label>
                            <select 
                                value={formData.professionalId} 
                                onChange={(e) => setFormData({...formData, professionalId: Number(e.target.value)})}
                                required
                                className="w-full mt-1 p-2 border rounded-md"
                            >
                                <option value={0}>Seleccione Profesional</option>
                                {professionals.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                        </div>
                        
                        {/* Fecha y Hora */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Fecha</label>
                                <input 
                                    type="date" 
                                    value={formData.date} 
                                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                                    required
                                    className="w-full mt-1 p-2 border rounded-md"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Hora</label>
                                <input 
                                    type="time" 
                                    value={formData.time} 
                                    onChange={(e) => setFormData({...formData, time: e.target.value})}
                                    required
                                    className="w-full mt-1 p-2 border rounded-md"
                                />
                            </div>
                        </div>

                        {/* Especialidad y Estado */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Especialidad</label>
                                <input 
                                    type="text" 
                                    value={formData.specialty} 
                                    onChange={(e) => setFormData({...formData, specialty: e.target.value})}
                                    required
                                    className="w-full mt-1 p-2 border rounded-md"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Estado</label>
                                <select 
                                    value={formData.status} 
                                    onChange={(e) => setFormData({...formData, status: e.target.value as FormAppointment['status']})}
                                    className="w-full mt-1 p-2 border rounded-md"
                                >
                                    <option value="PENDING">Pendiente</option>
                                    <option value="CONFIRMED">Confirmada</option>
                                    <option value="COMPLETED">Completada</option>
                                    <option value="CANCELLED">Cancelada</option>
                                </select>
                            </div>
                        </div>
                        
                        {/* Notas */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Notas</label>
                            <textarea 
                                value={formData.notes} 
                                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                                className="w-full mt-1 p-2 border rounded-md"
                            />
                        </div>

                        {/* Botones de acción */}
                        <div className="flex justify-between pt-4 border-t">
                            <Button type="button" variant="secondary" onClick={onClose} disabled={loading}>
                                Cancelar
                            </Button>
                            <div className="space-x-2">
                                {isEditing && (
                                    <Button type="button" variant="danger" onClick={handleDelete} disabled={loading}>
                                        Eliminar
                                    </Button>
                                )}
                                <Button type="submit" variant="primary" disabled={loading}>
                                    {loading ? 'Guardando...' : (isEditing ? 'Guardar Cambios' : 'Crear Cita')}
                                </Button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AppointmentModal;