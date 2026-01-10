import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ConfigProvider, type ConfigContextType } from './core/context/ConfigContext.tsx'
import { AuthProvider } from './core/context/AuthContext.tsx'
import App from './App.tsx'
import './index.css'

const queryClient = new QueryClient();

const config: ConfigContextType = {
  BASE_URL: "http://localhost:8000/api/",
  BASE_APP: "KS_EDM_ADMIN",
  TOKEN_ENDPOINT: "token/",
  THEME: "light",
  ROLES_ALLOWED: ["ADMIN", "STAFF", "USER"],
  FRONTEND_PATHS: [
    { name: "login", path: "/login"},
    { name: "dashboard", path: "/dashboard" },
  ],
  DEFAULT_PATHS: {
    login: "accounts/login/",
    token: "token/",
    refresh: "refresh/",
    me: "accounts/me",
  },
  BACKEND_PATHS: [
  ],
  DEFAULT_INFO: {
    appName: "KS EDM Admin",
    appDisplay: "Sistema de Control de Ingresos",
    appOwner: "Edificio Don Mikhail",
    appVersion: "1.0.0",
    appDeveloper: "KSystem Software",
    appCopyright: "2026"
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render
(
  <BrowserRouter>
    <ConfigProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </QueryClientProvider>
    </ConfigProvider>
  </BrowserRouter>
)
