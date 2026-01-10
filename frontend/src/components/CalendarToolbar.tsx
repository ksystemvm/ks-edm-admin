import type { ToolbarProps } from "react-big-calendar"
import type { CalendarEvent } from '../types'

export function CalendarToolbar(props: ToolbarProps<CalendarEvent, object>) {
  const { label, onNavigate, onView } = props;
  return (
    <div className="flex justify-between items-center mb-2">
      <div className="space-x-2">
        <button
          onClick={() => onNavigate("PREV")}
          className="bg-gray-200 px-2 py-1 rounded"
        >
          ← Anterior
        </button>
        <button
          onClick={() => onNavigate("TODAY")}
          className="bg-gray-200 px-2 py-1 rounded"
        >
          Hoy
        </button>
        <button
          onClick={() => onNavigate("NEXT")}
          className="bg-gray-200 px-2 py-1 rounded"
        >
          Siguiente →
        </button>
      </div>
      <span className="font-bold">{label}</span>
      <div className="space-x-2">
        <button
          onClick={() => onView("month")}
          className="bg-blue-500 text-white px-2 py-1 rounded"
        >
          Mes
        </button>
        <button
          onClick={() => onView("week")}
          className="bg-blue-500 text-white px-2 py-1 rounded"
        >
          Semana
        </button>
        <button
          onClick={() => onView("day")}
          className="bg-blue-500 text-white px-2 py-1 rounded"
        >
          Día
        </button>
      </div>
    </div>
  )
}