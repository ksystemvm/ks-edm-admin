// apps/frontend/src/App.tsx (Ejemplo de configuración)
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './routes/PrivateRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import PatientsPage from './pages/PatientsPage';


function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Ruta de Login */}
          <Route path="/login" element={<LoginPage />} />

          {/* Rutas Protegidas */}
          <Route 
            path="/" 
            element={
              <PrivateRoute allowedRoles={['ADMIN', 'PROFESSIONAL']}>
                <DashboardPage />
              </PrivateRoute>
            } 
          />
          <Route 
            path="/patients" 
            element={
              <PrivateRoute allowedRoles={['ADMIN']}>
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