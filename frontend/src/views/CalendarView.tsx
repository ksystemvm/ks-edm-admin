import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Calendar, Views } from "react-big-calendar"
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop"
import "react-big-calendar/lib/css/react-big-calendar.css"
import "react-big-calendar/lib/addons/dragAndDrop/styles.css"
import { localizer } from "../utils/localizer";
import { useAuth } from "../core/context/AuthContext";
import { useApi } from "../core/hooks/useApi";
import { CalendarToolbar } from "../components/CalendarToolbar";

import type { Appointment, CalendarEvent } from "../types";

const DnDCalendar = withDragAndDrop<CalendarEvent, object>(Calendar)

export function CalendarView() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const api = useApi();
  
  const { data: appointments = [], isLoading } = useQuery<Appointment[]>({
    queryKey: ["appointments"],
    queryFn: () => api.get<Appointment[]>("/appointments/?ordering=start"),
  });

  const mutation = useMutation({
    mutationFn: (updated: Appointment) => api.put<Appointment>(`/appointments/${updated.id}/`, updated),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["appointments"] }),
  })

  const moveEvent = ({ event, start, end }: any) => {
    if (!user?.is_staff) return
    mutation.mutate({ ...event.resource, start, end })
  }

  if (isLoading) return <p>Cargando citas...</p>

  return (
    <DnDCalendar
      localizer={localizer}
      events={appointments.map((a) => ({
        id: a.id,
        title: `${a.patient_detail?.first_name ?? ""} ${a.patient_detail?.last_name ?? ""} - ${a.title}`,
        start: new Date(a.start),
        end: new Date(a.end),
        resource: a,
      }))}
      startAccessor={(event) => event.start}
      endAccessor={(event) => event.end}
      style={{ height: "100%" }}
      views={[Views.MONTH, Views.WEEK, Views.DAY]}
      components={{ toolbar: CalendarToolbar }}
      selectable={!!user?.is_staff}
      onEventDrop={moveEvent}
      resizable={!!user?.is_staff}
      onEventResize={moveEvent}
      // eventPropGetter={(event) => {
      //   let backgroundColor = "var(--color-brand)"
      //   if (event.resource?.urgent) backgroundColor = "var(--color-urgent)"
      //   else if (event.resource?.type === "checkup") backgroundColor = "var(--color-patient)"
      //   else if (event.resource?.type === "therapy") backgroundColor = "var(--color-appointment)"
      //   return { style: { backgroundColor, color: "white", borderRadius: "6px" } }
      // }}
      
    />
  )

}