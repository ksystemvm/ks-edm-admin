// apps/frontend/src/App.tsx (Ejemplo de configuración)
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, PrivateRoute } from '@monorepo/core';


import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';

function App() {



  return (
    <BrowserRouter>
      <AuthProvider 
        BASE_URL={BASE_URL}
        BASE_APP={BASE_APP}
        frontend_locations={{
          login: Locations.login
        }}
        backend_endpoints={{
          profile: "profile/"
        }}
      >
        <Routes>
          {/* Ruta de Login */}
          <Route path={Locations.login} element={<LoginPage />} />

          {/* Rutas Protegidas */}
          <Route 
            path="/" 
            element={
              <PrivateRoute >
                <DashboardPage />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/patients" 
            element={
              <PrivateRoute >
                <PatientsPage />
              </PrivateRoute>
            } 
          />
          {/* ... otras rutas administrativas ... */}
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;