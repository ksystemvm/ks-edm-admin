// apps/frontend/src/hooks/useRegisterApi.ts

import { useAxiosInstance } from '../../../../packages/core/src/hooks/useAxiosInstance'

import type { selectorResponse } from '../../../../packages/ui/src/types'
import type { Country, State, Person } from '../models/register'

export const useRegisterApi = () => {
  const api = useAxiosInstance();

  const getCountry = async (): Promise<Country[]> => {
    const response = await api.get<selectorResponse<Country>>('register/country/');
      return response.data.results;
  }

  const getCountryDetail = async (id: number): Promise<Country> => {
    const response = await api.get<Country>(`register/country/${id}/`);
    return response.data;
  }

  const createCountry = async (data: Partial<Country>): Promise<Country> => {
    const response = await api.post<Country>('register/country', data);
    return response.data;
  }

  return {
    getCountry, getCountryDetail, createCountry
  }
}


