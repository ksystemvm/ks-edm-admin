import type { TTokenPayLoad, TUser } from '../types'
import { useLocalStorage } from '../hooks/useLocalStorage'

export const useStorageAuth = () => {

  const { loadFromStorage, saveToStorage, deleteStorage } = useLocalStorage()


  const keySection = "AUTH_DATA";
  const keyTOKEN = "TOKEN";
  const keyUSER = "USER";

  const setToken = (token: TTokenPayLoad) => {
    saveToStorage(keySection, keyTOKEN, token);
  } 

  const getToken = (): TTokenPayLoad | null => {
    return loadFromStorage<TTokenPayLoad>(keySection, keyTOKEN);
  }

  const setUserData = (userData: TUser) => {
    saveToStorage(keySection, keyUSER, userData);
  } 

  const getUserData = (): TUser | null => {
    return loadFromStorage<TUser>(keySection, keyUSER);
  }

  const delToken = () => {
    deleteStorage(keySection, keyTOKEN);
  }

  const delUserData = () => {
    deleteStorage(keySection, keyUSER);
  }

  // const setEmptyUser = (): TUser => {
  //   const emptyUser: TUser = {
  //     id: 0,
  //     username: "",
  //     email: "",
  //     role: "USER",
  //     is_staff: false,
  //     first_name: "",
  //     last_name: "",
  //     phone: "",
  //   }
  //   return emptyUser;
  // }

  return { 
    setToken, getToken, delToken,
    setUserData, getUserData, delUserData
  }

}


