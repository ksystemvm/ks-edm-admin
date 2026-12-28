export interface FilterOption {
  id: string;
  label: string;
  value: string;
}

export interface FilterGroup {
  id: string;
  title: string;
  type: 'radio' | 'checkbox-multi' | 'checkbox-boolean';
  options?: FilterOption[];
}

export type FilterState = Record<string, string | string[] | boolean>;

export type QueryParams = Record<string, string>;

export interface QueryRequestType {
  search?: string;
  filters?: FilterState;
}

export interface FeatureAddButtonType {
  label?: string;
  icon?: string;
  action: () => void;
}

export interface FeatureListViewClasses {
  header?: string;
  headerTitle?: string;
  headerSubtitle?: string;

}

