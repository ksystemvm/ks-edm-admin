Estructura del proyecto
Estilos globales y tokens: index.css

Entrada de la app: main.tsx

Ruteo y layout: App.tsx, layouts/DashboardLayout.tsx, components/Navbar.tsx, components/Sidebar.tsx

Autenticación: AuthContext.tsx, pages/Login.tsx

Utilidades HTTP y tipos: api.ts, types.ts

Calendario: components/CustomToolbar.tsx, views/CalendarView.tsx

Perfil y historial: views/UserProfile.tsx, views/UserHistory.tsx

Estilos globales y tokens (Tailwind v4)
css
/* src/index.css */
@import "tailwindcss";
@tailwind utilities;

@theme {
  --color-brand: #2563eb;
  --color-brand-light: #60a5fa;
  --color-brand-dark: #1e40af;

  --color-patient: #16a34a;
  --color-appointment: #9333ea;
  --color-urgent: #dc2626;
}
Entrada de la app
tsx
// src/main.tsx
import React from "react"
import ReactDOM from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { AuthProvider } from "./AuthContext"
import App from "./App"
import "./index.css"

ReactDOM.createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
)
Ruteo y layout
tsx
// src/App.tsx
import { Routes, Route, Navigate } from "react-router-dom"
import { useAuth } from "./AuthContext"
import { DashboardLayout } from "./layouts/DashboardLayout"
import { Login } from "./pages/Login"
import { CalendarView } from "./views/CalendarView"
import { UserProfile } from "./views/UserProfile"
import { UserHistory } from "./views/UserHistory"

export default function App() {
  const { user } = useAuth()
  const isAuthed = !!user

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={isAuthed ? <DashboardLayout /> : <Navigate to="/login" replace />}
      >
        <Route index element={<CalendarView />} />
        <Route path="profile" element={<UserProfile />} />
        <Route path="history" element={<UserHistory />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
tsx
// src/layouts/DashboardLayout.tsx
import { Outlet } from "react-router-dom"
import { Navbar } from "../components/Navbar"
import { Sidebar } from "../components/Sidebar"

export function DashboardLayout() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar />
        <main className="flex-1 p-6 bg-gray-50">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
tsx
// src/components/Navbar.tsx
import { useAuth } from "../AuthContext"
import { Link } from "react-router-dom"

export function Navbar() {
  const { user } = useAuth()
  return (
    <header className="bg-[--color-brand] text-white px-4 py-3 flex justify-between items-center">
      <h1 className="font-semibold">Panel</h1>
      <nav className="flex gap-4 items-center">
        <Link to="/" className="hover:underline">Calendario</Link>
        <Link to="/history" className="hover:underline">Historial</Link>
        <Link to="/profile" className="hover:underline">{user?.username}</Link>
      </nav>
    </header>
  )
}
tsx
// src/components/Sidebar.tsx
import { NavLink } from "react-router-dom"

export function Sidebar() {
  return (
    <aside className="w-64 bg-white border-r p-4">
      <h2 className="text-lg font-bold text-[--color-brand] mb-4">Navegación</h2>
      <nav className="space-y-2">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `block px-3 py-2 rounded ${isActive ? "bg-[--color-brand] text-white" : "hover:bg-gray-100"}`
          }
        >
          Calendario
        </NavLink>
        <NavLink
          to="/history"
          className={({ isActive }) =>
            `block px-3 py-2 rounded ${isActive ? "bg-[--color-brand] text-white" : "hover:bg-gray-100"}`
          }
        >
          Historial
        </NavLink>
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `block px-3 py-2 rounded ${isActive ? "bg-[--color-brand] text-white" : "hover:bg-gray-100"}`
          }
        >
          Perfil
        </NavLink>
      </nav>
    </aside>
  )
}

*Autenticación*

```tsx
// src/AuthContext.tsx
import { createContext, useContext, useEffect, useState } from "react"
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

  useEffect(() => {
    api<User>("/me")
      .then(setUser)
      .catch(() => setUser(null))
  }, [])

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

tsx
// src/pages/Login.tsx
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { apiPost } from "../api"
import { useAuth, User } from "../AuthContext"

export function Login() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const { setUser } = useAuth()

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      const { token } = await apiPost<{ token: string }>("/auth/login", { username, password })
      localStorage.setItem("token", token)
      const me = await api<User>("/me")
      setUser(me)
      navigate("/")
    } catch (err) {
      setError("Credenciales inválidas o error de servidor")
    }
  }

  return (
    <div className="min-h-screen grid place-items-center bg-gray-50">
      <form onSubmit={onSubmit} className="bg-white p-6 rounded shadow w-80 space-y-4">
        <h2 className="text-xl font-bold text-[--color-brand]">Iniciar sesión</h2>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <input
          className="w-full border rounded px-3 py-2"
          placeholder="Usuario"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          className="w-full border rounded px-3 py-2"
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className="w-full bg-[--color-brand] text-white py-2 rounded">Entrar</button>
      </form>
    </div>
  )
}

Utilidades HTTP y tipos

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

ts
// src/types.ts
export interface Appointment {
  id: number
  title: string
  start: string
  end: string
  urgent?: boolean
  type?: "checkup" | "therapy" | "other"
  patient_detail?: {
    first_name: string
    last_name: string
  }
}
Calendario: localizer, toolbar y permisos
ts
// src/utils/localizer.ts
import { dateFnsLocalizer } from "react-big-calendar"
import { format, parse, startOfWeek, getDay } from "date-fns"
import es from "date-fns/locale/es"

const locales = { es }

export const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
})
tsx
// src/components/CustomToolbar.tsx
interface CustomToolbarProps {
  label: string
  onNavigate: (action: "PREV" | "NEXT" | "TODAY" | "DATE", newDate?: Date) => void
  onView: (view: "month" | "week" | "day" | "agenda") => void
}

export function CustomToolbar({ label, onNavigate, onView }: CustomToolbarProps) {
  return (
    <div className="flex justify-between items-center mb-2">
      <div className="space-x-2">
        <button onClick={() => onNavigate("PREV")} className="bg-gray-200 px-2 py-1 rounded">← Anterior</button>
        <button onClick={() => onNavigate("TODAY")} className="bg-gray-200 px-2 py-1 rounded">Hoy</button>
        <button onClick={() => onNavigate("NEXT")} className="bg-gray-200 px-2 py-1 rounded">Siguiente →</button>
      </div>
      <span className="font-bold">{label}</span>
      <div className="space-x-2">
        <button onClick={() => onView("month")} className="bg-[--color-brand] text-white px-2 py-1 rounded">Mes</button>
        <button onClick={() => onView("week")} className="bg-[--color-brand] text-white px-2 py-1 rounded">Semana</button>
        <button onClick={() => onView("day")} className="bg-[--color-brand] text-white px-2 py-1 rounded">Día</button>
      </div>
    </div>
  )
}
tsx
// src/views/CalendarView.tsx
import { useEffect, useState } from "react"
import { Calendar, Views } from "react-big-calendar"
import "react-big-calendar/lib/css/react-big-calendar.css"
import { localizer } from "../utils/localizer"
import { useAuth } from "../AuthContext"
import { api, apiPut } from "../api"
import type { Appointment } from "../types"
import { CustomToolbar } from "../components/CustomToolbar"

export function CalendarView() {
  const { user } = useAuth()
  const [events, setEvents] = useState<any[]>([])
  const [view, setView] = useState(Views.WEEK)
  const [date, setDate] = useState(new Date())

  useEffect(() => {
    api<Appointment[]>("/appointments/?ordering=start").then((data) => {
      const mapped = data.map((a) => ({
        id: a.id,
        title: `${a.patient_detail?.first_name ?? ""} ${a.patient_detail?.last_name ?? ""} - ${a.title}`,
        start: new Date(a.start),
        end: new Date(a.end),
        resource: a,
      }))
      setEvents(mapped)
    })
  }, [])

  const moveEvent = async ({ event, start, end }: any) => {
    if (!user?.is_staff) return
    const updated = { ...event.resource, start, end }
    await apiPut(`/appointments/${event.id}/`, updated)
    setEvents((prev) => prev.map((ev) => (ev.id === event.id ? { ...ev, start, end } : ev)))
  }

  return (
    <div className="bg-white p-4 rounded-lg shadow h-[80vh]">
      <h2 className="text-xl font-semibold mb-4">Calendario de citas</h2>
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        style={{ height: "100%" }}
        views={[Views.MONTH, Views.WEEK, Views.DAY]}
        view={view}
        date={date}
        onView={(newView) => setView(newView)}
        onNavigate={(newDate) => setDate(newDate)}
        components={{ toolbar: CustomToolbar }}
        selectable={!!user?.is_staff}
        onEventDrop={moveEvent}
        resizable={!!user?.is_staff}
        onEventResize={moveEvent}
        popup
        eventPropGetter={(event) => {
          let backgroundColor = "var(--color-brand)"
          if (event.resource?.urgent) backgroundColor = "var(--color-urgent)"
          else if (event.resource?.type === "checkup") backgroundColor = "var(--color-patient)"
          else if (event.resource?.type === "therapy") backgroundColor = "var(--color-appointment)"
          return { style: { backgroundColor, color: "white", borderRadius: "6px", padding: "2px 4px" } }
        }}
      />
      {!user?.is_staff && (
        <p className="mt-3 text-sm text-gray-600">
          Modo lectura: solo puedes ver el calendario y tus citas asignadas.
        </p>
      )}
    </div>
  )
}
Perfil y historial
tsx
// src/views/UserProfile.tsx
import { useAuth } from "../AuthContext"

export function UserProfile() {
  const { user } = useAuth()
  if (!user) return <p>No hay usuario autenticado</p>

  return (
    <div className="bg-white shadow rounded p-4">
      <h2 className="text-xl font-bold text-[--color-brand]">Perfil</h2>
      <div className="mt-2 space-y-1">
        <p><strong>Nombre:</strong> {user.first_name} {user.last_name}</p>
        <p><strong>Usuario:</strong> {user.username}</p>
        {user.email && <p><strong>Email:</strong> {user.email}</p>}
        <p><strong>Rol:</strong> {user.is_staff ? "Staff" : "Usuario estándar"}</p>
      </div>
    </div>
  )
}
tsx
// src/views/UserHistory.tsx
import { useEffect, useState } from "react"
import { api } from "../api"

interface HistoryItem {
  action: string
  timestamp: string
  appointmentTitle?: string
}

export function UserHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([])
  useEffect(() => {
    api<HistoryItem[]>("/history").then(setHistory).catch(() => setHistory([]))
  }, [])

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