import { useState } from "react";

export type Validator<T> = (value: T) => string | null;

export function useFormField<T>(
  initialValue: T,
  validator?: Validator<T>,
) {
  const [value, setValue] = useState<T>(initialValue);
  const [error, setError] = useState<string | null>(null);

  const onChange = (newValue: T) => {
    setValue(newValue);
    if (validator) {
      setError(validator(newValue));
    }
  };

  return { value, onChange, error };
}