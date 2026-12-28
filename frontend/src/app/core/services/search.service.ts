import { computed, Injectable, signal } from '@angular/core';
import { FilterGroup, FilterState, QueryParams } from '../../shared/components/components.interface';

@Injectable({
  providedIn: 'root'
})
export class SearchService {
  public searchTerm = signal<string>('');
  public filterGroups = signal<FilterGroup[]>([]);
  public filterValues = signal<FilterState>({});
  public queryParams = signal<QueryParams>({});

  private initialValues = signal<FilterState>({});

  public updateSearch(term: string): void {
    this.searchTerm.set(term.trim());
  }

  public clearSearch(): void {
    this.searchTerm.set('');
  }

  public setFilterInitialValues(initialValues: FilterState): void {
    this.initialValues.set(initialValues);
    const init = initialValues;
    if (Object.keys(init).length > 0 && Object.keys(this.filterValues()).length === 0) {
      this.filterValues.set({ ...init });
    }
    this.setQueryParams();
  }

  public setQueryParams() {
    const state = this.filterValues();
    const params: QueryParams = {};

    for (const [key, value] of Object.entries(state)) {
      if (Array.isArray(value) && value.length > 0) {
        params[key] = value.join(','); // Ej: categories=electronics,home
      } else if (typeof value === 'boolean' && value) {
        params[key] = 'true';
      } else if (typeof value === 'string' && value.trim() !== '') {
        params[key] = value;
      }
    }
    this.queryParams.set(params);
  }

  public resetFilters(): void {
    this.filterValues.set(this.initialValues());
    this.setQueryParams();
  }

  public updateFilterValues(groupId: string, value: string | boolean): void {
    this.filterValues.update((current) => ({
      ...current,
      [groupId]: value
    }));
  }

  


}