import { useQuery } from "@tanstack/react-query"
import { useApi } from "../core/hooks/useApi"

interface HistoryItem {
  action: string;
  timestamp: string;
  appointmentTitle?: string;
}

export function UserHistory() {
  const api = useApi()
  const { data: history = [], isLoading } = useQuery({
    queryKey: ["history"],
    queryFn: () => api.get<HistoryItem[]>("/history"),
  })

  if (isLoading) return <p>Cargando historial...</p>

  return (
    <div className="bg-white shadow rounded p-4">
      <h2 className="text-xl font-bold text-[--color-brand]">Historial de acciones</h2>
      <ul className="mt-3 space-y-2">
        {history.map((h, i) => (
          <li key={i} className="text-sm text-gray-700">
            {new Date(h.timestamp).toLocaleString()} → {h.action}
            {h.appointmentTitle ? ` en ${h.appointmentTitle}` : ""}
          </li>
        ))}
        {history.length === 0 && <li className="text-sm text-gray-500">Sin acciones registradas.</li>}
      </ul>
    </div>
  )
}
