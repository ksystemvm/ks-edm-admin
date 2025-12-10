import type 
import type { TFrontendLocationsExtends } from '../types';

export const Config = () => {
  // URL base del backend Django
  const BASE_URL = 'http://localhost:8000/api/'; 

  // Nombre base de la App
  const BASE_APP = 'ks_edm_admin';

  // Rutas predeterminadas del frontend
  const Locations: TFrontendLocationsExtends = {
    login: "/login",
  }

  

  return { BASE_URL, BASE_APP, Locations,  }

}



