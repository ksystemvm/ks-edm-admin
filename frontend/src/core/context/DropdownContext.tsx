// DropdownContext.tsx
import { createContext, useContext, useState, useCallback } from "react"

export function useDropdown() {
  // Id del Dropdown abierto (null: ninguno está abierto)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  
  // Abrir un dropdown específico
  const open = useCallback((id: string) => {
    setOpenDropdown(id);
  }, []);

  // Cerrar el dropdown
  const close = useCallback(() => {
    setOpenDropdown(null);
  }, [])

  // Alternar
  const toggle = useCallback((id: string) => {
    setOpenDropdown(prev => (prev === id ? null : id))
  }, [])

  return { openDropdown, open, close, toggle }
}

const DropdownContext = createContext<ReturnType<typeof useDropdown> | null>(null)

export function DropdownProvider({ children }: { children: React.ReactNode }) {
  const dropdown = useDropdown()
  return (
    <DropdownContext.Provider value={dropdown}>
      {children}
    </DropdownContext.Provider>
  )
}

export function useDropdownContext() {
  const ctx = useContext(DropdownContext)
  if (!ctx) throw new Error("useDropdownContext must be used inside DropdownProvider")
  return ctx
}
