import { useQuery } from "@tanstack/react-query"
import { useApi } from "../core/hooks/useApi"

import type { TUser } from "../core/types"

export function UserProfile() {
  const api = useApi();
  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.get<TUser>("me/"),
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
