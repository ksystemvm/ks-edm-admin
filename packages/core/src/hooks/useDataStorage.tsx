import { useState } from "react";

type TDataStorageKeys = 'access_token' | 'refresh_token';

interface TDataStorage {
  access_token?: string,
  refresh_token?: string,
}

const useDataStorage = (BASE_APP: string) => {

  const [dataStorage, valueDataStorage] = useState<TDataStorage | undefined>(undefined)

  const resetDataStorage = () => {
    const initData: TDataStorage = {
      access_token: "",
      refresh_token: "",
    }
    valueDataStorage(initData);
    localStorage.setItem(BASE_APP, JSON.stringify(dataStorage))
  }

  const getDataStorage = () => {
    const tempData = localStorage.getItem(BASE_APP)
    if (tempData) {
      valueDataStorage(JSON.parse(tempData))
    }
    return dataStorage;
  }

  const updateDataStorage = (key: TDataStorageKeys, value: string | undefined) => {
    if (value) {
      const getData = getDataStorage();
      if (getData) {
        getData[key] = value;
        localStorage.setItem(BASE_APP, JSON.stringify(getData));
      }
    }
  }

  const setDataStorage = ({access_token, refresh_token}: TDataStorage) => {
    updateDataStorage("access_token", access_token);
    updateDataStorage("refresh_token", refresh_token);
  }

  return { resetDataStorage, getDataStorage, setDataStorage }

}

export default useDataStorage;
