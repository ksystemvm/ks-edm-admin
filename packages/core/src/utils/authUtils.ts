import type { AuthData } from "../types";

/**
 * Genera la clave única para localStorage basada en el nombre de la aplicación.
 * @param appKey El nombre de la aplicación (ej: 'RENTAL_APP').
 * @returns La clave completa de localStorage (ej: 'AUTH_DATA_RENTAL_APP').
 */
const getStorageKey = (appKey: string): string => `AUTH_DATA_${appKey}`;


/**
 * Recupera los datos de autenticación (tokens, user data) de localStorage.
 * @param appKey El nombre de la aplicación.
 * @returns Un objeto AuthData si existe y es válido, o un objeto vacío.
 */
export const getAuthData = (appKey: string): AuthData => {
    const key = getStorageKey(appKey);
    const data = localStorage.getItem(key);

    if (!data) {
        // Si no hay datos, retorna el estado inicial de AuthData (sin tokens)
        return { token: '', refreshToken: '' }; 
    }

    try {
        const parsedData: AuthData = JSON.parse(data);
        
        // Se asegura de que, al menos, las propiedades token y refreshToken existan
        return {
            token: parsedData.token || '',
            refreshToken: parsedData.refreshToken || '',
            user: parsedData.user
        } as AuthData; 
        
    } catch (e) {
        console.error(`[${appKey}] Error al parsear datos de autenticación de localStorage:`, e);
        // En caso de error de parseo (ej: JSON inválido), retorna vacío para forzar logout
        return { token: '', refreshToken: '' };
    }
};


/**
 * Almacena los datos de autenticación en localStorage bajo la clave única de la aplicación.
 * @param appKey El nombre de la aplicación.
 * @param data El objeto AuthData a almacenar.
 */
export const setAuthData = (appKey: string, data: AuthData): void => {
    const key = getStorageKey(appKey);
    
    // Almacena solo las propiedades necesarias para evitar guardar basura
    const dataToStore = {
        token: data.token,
        refreshToken: data.refreshToken,
        user: data.user,
    };
    
    localStorage.setItem(key, JSON.stringify(dataToStore));
};


/**
 * Elimina los datos de autenticación de localStorage para la aplicación específica.
 * @param appKey El nombre de la aplicación.
 */
export const clearAuthData = (appKey: string): void => {
    const key = getStorageKey(appKey);
    localStorage.removeItem(key);
};