📌 Arquitectura con React Query
Configuración global

Instalar:

bash
npm install @tanstack/react-query
Crear un QueryClient y envolver la app.

Autenticación

AuthContext mantiene al usuario.

Peticiones (/me, /auth/login) se hacen con React Query.

Calendario

useQuery para cargar citas.

useMutation para mover/editar citas.

Cache automático y revalidación.

Perfil e historial

useQuery para /me y /history.

📌 Configuración global
tsx
// src/main.tsx
import React from "react"
import ReactDOM from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AuthProvider } from "./AuthContext"
import App from "./App"
import "./index.css"

const queryClient = new QueryClient()

ReactDOM.createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </BrowserRouter>
)

📌 API utils

```ts
// src/api.ts
const BASE = "/api"

function authHeaders() {
  const token = localStorage.getItem("token")
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(init?.headers || {}),
    },
    credentials: "include",
  })
  if (!res.ok) throw new Error("API error")
  return res.json()
}

export async function apiPost<T>(path: string, body: any): Promise<T> {
  return api<T>(path, { method: "POST", body: JSON.stringify(body) })
}

export async function apiPut<T>(path: string, body: any): Promise<T> {
  return api<T>(path, { method: "PUT", body: JSON.stringify(body) })
}
```

📌 AuthContext con React Query

```tsx
// src/AuthContext.tsx
import { createContext, useContext, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { api } from "./api"

export interface User {
  id: number
  username: string
  first_name: string
  last_name: string
  email?: string
  is_staff: boolean
}

interface AuthContextType {
  user: User | null
  setUser: (u: User | null) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)

  useQuery({
    queryKey: ["me"],
    queryFn: () => api<User>("/me"),
    onSuccess: setUser,
    onError: () => setUser(null),
  })

  const logout = () => {
    setUser(null)
    localStorage.removeItem("token")
  }

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider")
  return ctx
}
```

📌 Calendario con React Query

```tsx
// src/views/CalendarView.tsx
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Calendar, Views } from "react-big-calendar"
import "react-big-calendar/lib/css/react-big-calendar.css"
import { localizer } from "../utils/localizer"
import { useAuth } from "../AuthContext"
import { api, apiPut } from "../api"
import type { Appointment } from "../types"
import { CustomToolbar } from "../components/CustomToolbar"

export function CalendarView() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ["appointments"],
    queryFn: () => api<Appointment[]>("/appointments/?ordering=start"),
  })

  const mutation = useMutation({
    mutationFn: (updated: Appointment) => apiPut(`/appointments/${updated.id}/`, updated),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["appointments"] }),
  })

  const moveEvent = ({ event, start, end }: any) => {
    if (!user?.is_staff) return
    mutation.mutate({ ...event.resource, start, end })
  }

  if (isLoading) return <p>Cargando citas...</p>

  return (
    <Calendar
      localizer={localizer}
      events={appointments.map((a) => ({
        id: a.id,
        title: `${a.patient_detail?.first_name ?? ""} ${a.patient_detail?.last_name ?? ""} - ${a.title}`,
        start: new Date(a.start),
        end: new Date(a.end),
        resource: a,
      }))}
      startAccessor="start"
      endAccessor="end"
      style={{ height: "100%" }}
      views={[Views.MONTH, Views.WEEK, Views.DAY]}
      components={{ toolbar: CustomToolbar }}
      selectable={!!user?.is_staff}
      onEventDrop={moveEvent}
      resizable={!!user?.is_staff}
      onEventResize={moveEvent}
      eventPropGetter={(event) => {
        let backgroundColor = "var(--color-brand)"
        if (event.resource?.urgent) backgroundColor = "var(--color-urgent)"
        else if (event.resource?.type === "checkup") backgroundColor = "var(--color-patient)"
        else if (event.resource?.type === "therapy") backgroundColor = "var(--color-appointment)"
        return { style: { backgroundColor, color: "white", borderRadius: "6px" } }
      }}
    />
  )
}
```

📌 Perfil e historial con React Query

tsx
// src/views/UserProfile.tsx
import { useQuery } from "@tanstack/react-query"
import { api } from "../api"
import { User } from "../AuthContext"

export function UserProfile() {
  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: () => api<User>("/me"),
  })

  if (!user) return <p>No hay usuario autenticado</p>

  return (
    <div className="bg-white shadow rounded p-4">
      <h2 className="text-xl font-bold text-[--color-brand]">Perfil</h2>
      <p><strong>Nombre:</strong> {user.first_name} {user.last_name}</p>
      <p><strong>Usuario:</strong> {user.username}</p>
      {user.email && <p><strong>Email:</strong> {user.email}</p>}
      <p><strong>Rol:</strong> {user.is_staff ? "Staff" : "Usuario estándar"}</p>
    </div>
  )
}
tsx
// src/views/UserHistory.tsx
import { useQuery } from "@tanstack/react-query"
import { api } from "../api"

interface HistoryItem {
  action: string
  timestamp: string
  appointmentTitle?: string
}

export function UserHistory() {
  const { data: history = [], isLoading } = useQuery({
    queryKey: ["history"],
    queryFn: () => api<HistoryItem[]>("/history"),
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
✅ Resultado
Toda la aplicación usa React Query para datos.

Cache y sincronización automáticas.

Mutaciones con invalidación de queries.

Perfil e historial conectados al mismo estado.

Permisos aplicados según is_staff.