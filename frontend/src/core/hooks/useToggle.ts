import { useState, useCallback } from "react";

export const useToggle = (initialState: boolean = false): [boolean, () => void, (value: boolean) => void] => {
  const [value, setValue] = useState<boolean>(initialState);

  const toggle = useCallback(
    () => {
      setValue(prev => !prev);
    },
    []
  );

  return [value, toggle, setValue];
}