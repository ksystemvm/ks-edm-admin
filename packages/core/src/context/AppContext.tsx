// packages/core/src/context/AppContext.tsx

import React, { createContext, useContext, type ReactNode } from "react";
import type { AppConfig } from "../types";

const AppContext = createContext<AppConfig | undefined>(undefined)

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
      throw new Error("useAppContext debe ser usado dentro de un AppProvider");
  }
  return context;
}

interface AppProviderProps {
  children: ReactNode;
  config: AppConfig;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children, config }) => {
  return (
    <AppContext.Provider value={config}>
      {children}
    </AppContext.Provider>
  )
}