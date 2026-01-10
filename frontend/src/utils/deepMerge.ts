type AnyObject = { [key: string]: any };

export function deepGenericMergeStrings(obj1: AnyObject, obj2: AnyObject): AnyObject {
  const result: AnyObject = { ...obj1 };

  for (const key in obj2) {
    if (obj2.hasOwnProperty(key)) {
      if (key in result) {
        // Si ambos son objetos, hacemos merge recursivo
        if (typeof result[key] === "object" && typeof obj2[key] === "object") {
          result[key] = deepGenericMergeStrings(result[key], obj2[key]);
        }
        // Si ambos son strings, los concatenamos con espacio
        else if (typeof result[key] === "string" && typeof obj2[key] === "string") {
          result[key] = `${result[key]} ${obj2[key]}`;
        }
        // Si no, dejamos el valor de obj2
        else {
          result[key] = obj2[key];
        }
      } else {
        result[key] = obj2[key];
      }
    }
  }

  return result;
}

// Definimos un tipo genérico para objetos
type DeepMerge<T> = {
  [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends object
      ? DeepMerge<T[K]>
      : T[K];
};

export function deepMergeStrings<T extends object>(obj1: T, obj2: T): DeepMerge<T> {
  const result: any = { ...obj1 };

  for (const key in obj2) {
    if (obj2.hasOwnProperty(key)) {
      if (key in result) {
        // Si ambos son objetos, merge recursivo
        if (typeof result[key] === "object" && typeof obj2[key] === "object") {
          result[key] = deepMergeStrings(result[key], obj2[key]);
        }
        // Si ambos son strings, concatenamos con espacio
        else if (typeof result[key] === "string" && typeof obj2[key] === "string") {
          result[key] = `${result[key]} ${obj2[key]}`;
        } else {
          result[key] = obj2[key];
        }
      } else {
        result[key] = obj2[key];
      }
    }
  }

  return result;
}
