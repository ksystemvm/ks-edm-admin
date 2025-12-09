// apps/frontend/src/api/axiosInstance.ts

import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { useDataStorage } from '@monorepo/ui';

// URL base del backend Django
const BASE_URL = 'http://localhost:8000/api/'; 

// Nombre base de la App
const BASE_APP = 'ks_edm_admin';



const axiosInstance = axios.create({
    baseURL: BASE_URL,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    }
});


// Interceptor para el refresco de tokens
axiosInstance.interceptors.request.use(async req => {

    const { resetDataStorage, getDataStorage, setDataStorage } = useDataStorage(BASE_APP);
    
    const data = getDataStorage()

    if (!data) return req; 
    if (data) { if (!data.access_token) return req; }

    req.headers.Authorization = `Bearer ${data.access_token}`;

    // Revisa si el token está a punto de expirar
    if (data.access_token) {
      const user: { exp: number } = jwtDecode(data.access_token);
      const isExpired = user.exp < ((Date.now() / 1000) + 60); // Expira en menos de 60 segundos
      if (!isExpired) {
          return req;
      }
    }

    // Si el token expiró, intenta refrescarlo
    if (data.refresh_token) {
        try {
            const response = await axios.post(`${BASE_URL}token/refresh/`, {
                refresh: data.refresh_token
            });
            
            const newAccessToken = response.data.access;

            setDataStorage({access_token: newAccessToken})
            req.headers.Authorization = `Bearer ${newAccessToken}`;
            
        } catch (error) {
            // Si el refresco falla (refresh token expirado), se forza el logout
            console.error("Fallo al refrescar el token. Redirigiendo a login.");
            resetDataStorage();
            localStorage.clear();
            window.location.href = '/login'; 
            return Promise.reject(error);
        }
    }

    return req;
});

export default axiosInstance;