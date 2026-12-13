import { computed, Injectable, signal } from '@angular/core';

export interface FilterOption {
  id: string;
  label: string;
  value: string;
}

export interface FilterGroup {
  id: string;
  label: string;
  type: 'radio' | 'checkbox-multi' | 'checkbox-boolean';
  options?: FilterOption[]; 
}

export type FilterState = Record<string, string | string[] | boolean>;

@Injectable({
  providedIn: 'root'
})
export class FiltersService {
  private filters = signal<FilterState>({});
  
  public filterGroups = signal<FilterGroup[]>([]);
  public filterValues = signal<FilterState>({});

  public activeFiltersCount = computed(() => {
    const state = this.filterValues();
    let count = 0;
    for (const key in state) {
      const val = state[key];
      if (Array.isArray(val)) count += val.length;
      else if (typeof val === 'boolean' && val) count += 1;
      else if (typeof val === 'string' && val !== '') count += 1;
    }
    return count;
  });

  public updateRadioFilter(groupId: string, value: string): void {
    this.filterValues.update((current) => ({
      ...current,
      [groupId]: value
    }));
    this.filters.set(this.filterValues());
  }

  public updateMultiCheckboxFilter(groupId: string, value: string, checkboxValue: boolean): void {
    const isChecked = checkboxValue;

    this.filterValues.update((current) => {
      const currentList = Array.isArray(current[groupId]) ? [...(current[groupId] as string[])] : [];
      const updatedList = isChecked
        ? [...currentList, value]
        : currentList.filter((item) => item !== value);

      return {
        ...current,
        [groupId]: updatedList
      };
    });
    this.filters.set(this.filterValues());
  }

  public updateBooleanCheckboxFilter(groupId: string, checkboxValue: boolean): void {
    const isChecked = checkboxValue;

    this.filterValues.update((current) => ({
      ...current,
      [groupId]: isChecked
    }));
    this.filters.set(this.filterValues());
  }

  public getFilters = computed(() => (this.filters()))

  public resetFilters() {
    this.filters.set({});
    this.filterGroups.set([]);
    this.filterValues.set({});
  }

}