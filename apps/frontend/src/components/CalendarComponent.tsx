// apps/frontend/src/components/CalendarComponent.tsx
import React, { useState, useEffect } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import axiosInstance from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';
import AppointmentModal from './AppointmentModal';
import type { AppointmentData } from '../types';

moment.locale('es', {
    week: { dow: 1 } // Lunes como primer día de la semana
});
const localizer = momentLocalizer(moment);

// Tipos para el calendario (react-big-calendar Event)
interface CalendarEvent {
    id: number;
    title: string;
    start: Date;
    end: Date;
    resource: AppointmentData; // Referencia a los datos completos
}

const CalendarComponent: React.FC = () => {
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedAppointment, setSelectedAppointment] = useState<AppointmentData | null>(null);
    const { user } = useAuth();

    // 🔄 Función para obtener las citas desde Django
    const fetchAppointments = async () => {
        try {
            const response = await axiosInstance.get('appointments/');
            
            // Mapear datos de Django al formato de calendario
            const mappedEvents: CalendarEvent[] = response.data.map((appt: AppointmentData) => ({
                id: appt.id,
                title: `${appt.patient_info.user.first_name} ${appt.patient_info.user.last_name} [${appt.status_display}]`,
                start: moment(appt.date_time).toDate(),
                // Asumimos 1 hora de duración para el final
                end: moment(appt.date_time).add(1, 'hour').toDate(), 
                resource: appt,
            }));
            setEvents(mappedEvents);
        } catch (error) {
            console.error('Error al cargar citas:', error);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    // 🖱️ Manejar clic en un evento existente
    const handleSelectEvent = (event: CalendarEvent) => {
        setSelectedAppointment(event.resource);
        setIsModalOpen(true);
    };

    // ➕ Manejar clic en un slot vacío (para crear nueva cita)
    const handleSelectSlot = ({ start, end }: { start: Date, end: Date }) => {
        // Establecer una cita base para la creación, usando la fecha seleccionada
        setSelectedAppointment({ 
            id: 0, 
            date_time: moment(start).toISOString(),
            // Valores predeterminados o vacíos para la creación
            status_display: 'PENDIENTE',
            specialty: '', patient: 0, professional: user?.user_id || 0,
            patient_info: { user: { first_name: '', last_name: '' } }, professional_info: { user: { first_name: '', last_name: '' } },
            status: "PENDING",
            notes: "",
        });
        setIsModalOpen(true);
    };

    // Estilos basados en el estado
    const eventStyleGetter = (event: CalendarEvent) => {
        let backgroundColor = '#3174ad'; // Default Blue
        if (event.resource.status_display === 'Confirmada') backgroundColor = '#4caf50'; // Green
        if (event.resource.status_display === 'Cancelada') backgroundColor = '#f44336'; // Red
        
        return {
            style: { backgroundColor }
        };
    };

    return (
        <div style={{ height: 700 }}>
            <Calendar
                localizer={localizer}
                events={events}
                startAccessor="start"
                endAccessor="end"
                style={{ margin: '50px' }}
                onSelectEvent={handleSelectEvent}
                onSelectSlot={handleSelectSlot}
                selectable // Permite seleccionar slots vacíos
                eventPropGetter={eventStyleGetter}
                messages={{ // Mensajes en español
                    next: "Siguiente",
                    previous: "Anterior",
                    today: "Hoy",
                    month: "Mes",
                    week: "Semana",
                    day: "Día",
                    agenda: "Agenda",
                    date: "Fecha",
                    time: "Hora",
                    event: "Evento",
                    noEventsInRange: "No hay citas en este rango.",
                }}
            />

            {/* Modal para Crear/Editar Cita */}
            {isModalOpen && (
                <AppointmentModal
                    appointment={selectedAppointment}
                    onClose={() => setIsModalOpen(false)}
                    onSave={() => {
                        fetchAppointments(); // Refrescar citas después de guardar
                        setIsModalOpen(false);
                    }}
                />
            )}
        </div>
    );
};

export default CalendarComponent;