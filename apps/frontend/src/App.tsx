// apps/frontend/src/App.tsx

import { BrowserRouter } from "react-router-dom";
import AppRouter from "./AppRouter";

import { AppProvider } from '../../../packages/core/src/context/AppContext'
import { AuthProvider } from '../../../packages/core/src/context/AuthContext'
import type { AppConfig } from '../../../packages/core/src/types'

function App() {
  const appConfig: AppConfig = {
    BASE_URL: "http://localhost:8000/api/",
    BASE_APP: "KS_EDM_ADMIN",
    TOKEN_ENDPOINT: "token/",
    FRONTEND_LOGIN_PATH: '/login',
    FRONTEND_DASHBOARD_PATH: '/dashboard',
  }

  return (  
    <BrowserRouter>
      <AppProvider config={appConfig}>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;