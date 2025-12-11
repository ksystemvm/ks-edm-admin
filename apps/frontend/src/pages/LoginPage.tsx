// apps/frontend/src/pages/LoginPage.tsx
import React, { useState } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../../packages/core/src/context/AuthContext';
import type{ AuthData } from '../../../../packages/core/src/types';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { 
    login, 
    BASE_URL, 
    TOKEN_ENDPOINT,
    FRONTEND_DASHBOARD_PATH,
  } = useAuth();

  const from = location.state?.from || FRONTEND_DASHBOARD_PATH;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loginURL = `${BASE_URL}${TOKEN_ENDPOINT}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
        
    try {
      const response = await axios.post(loginURL, {
        username: username,
        password: password,
      });

      const authData: AuthData = {
        token: response.data.access,
        refreshToken: response.data.refresh,
      }
      
      login(authData);
      navigate(from, { replace: true }); // Redirigir al Dashboard al iniciar sesión

    } catch (err) {
      setError('Credenciales inválidas o error de conexión. Intente de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-center text-gray-900">Iniciar Sesión</h2>
                
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700">Usuario</label>
            <input
              id="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">Contraseña</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {error && <p className="text-sm font-medium text-red-600">{error}</p>}

            <button type="submit" className="w-full">
              Acceder al Sistema
            </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;