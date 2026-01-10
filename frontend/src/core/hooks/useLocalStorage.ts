// frontend/src/core/hooks/useLocalStorage.ts

import { useConfig } from '../context/ConfigContext';

export const useLocalStorage = () => {
  const { BASE_APP } = useConfig();

  /**
   * Recupera los datos de localStorage.
   * @param key Identificador del item almacenado
   * @returns Un objeto AuthData si existe y es válido, o un objeto vacío.
   */
  const loadFromStorage = <T = any>(keyStorage: string, keyData?: string): T | null => {
    const keyApp = `${BASE_APP}_${keyStorage}`;
    const data = localStorage.getItem(keyApp);

    if (!data) return null; 

    try {
      const parsedData = JSON.parse(data);
      // console.log(parsedData);
      if (!keyData) return parsedData;
      if (keyData in parsedData) return parsedData[keyData] as T;
      return null
    } catch (error) {
      console.error(`[Error al parsear datos del localStorage en ${keyApp}]:`, error);
      return null;
    }
  };

  /**
   * Almacena los datos en localStorage bajo una clave única combinada con el nombre de la aplicación.
   * @param key Identificador para almacenar el item
   * @param data El objeto a almacenar.
   */
  const saveToStorage = <T = any>(keyStorage: string, keyData: string, valueData: T): void => {
    const keyApp = `${BASE_APP}_${keyStorage}`;
    try {
      const existing = loadFromStorage(keyStorage) || {};
      existing[keyData] = valueData;
      localStorage.setItem(keyApp, JSON.stringify(existing));
    } catch (error) {
      console.error("Error guardando en localStorage", error);
    }
  };

  /**
   * Almacena los datos en localStorage bajo una clave única combinada con el nombre de la aplicación.
   * @param key Identificador para almacenar el item
   * @param data El objeto a almacenar.
   */
  const deleteStorage = (keyStorage: string, keyData?: string): void => {
    const keyApp = `${BASE_APP}_${keyStorage}`;
    try {
      if (keyData) {
        const existing = loadFromStorage(keyStorage) || {};
        delete existing[keyData];
        localStorage.setItem(keyApp, JSON.stringify(existing));
      } else {
        localStorage.removeItem(keyApp);
      }
    } catch (error) {
      console.error("Error eliminando en localStorage", error);
    }
  };

  return { loadFromStorage, saveToStorage, deleteStorage }

}