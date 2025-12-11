// packages\ui\src\types\index.ts

export interface selectorResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}