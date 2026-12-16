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

export interface LayoutMainViewClasses {
  mainContainer?: string;
  headerMobile?: string;
  headerMobileTitle?: string;
  headerMobileSubtitle?: string;
  headerMobileButton?: string;
}