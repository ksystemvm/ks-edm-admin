import { Component, signal, computed, output } from '@angular/core';
import { CommonModule } from '@angular/common';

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

@Component({
  selector: 'app-filter-menu',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './filter-menu.component.html'
})
export class FilterMenuComponent {
  public filtersChanged = output<FilterState>();

  // Definición dinámica del menú de filtros
  public filterGroups: FilterGroup[] = [
    {
      id: 'sortBy',
      title: 'Ordenar Por',
      type: 'radio',
      options: [
        { id: 'sort_newest', label: 'Newest Arrivals', value: '-created_at' },
        { id: 'sort_price_asc', label: 'Price: Low to High', value: 'price' },
        { id: 'sort_price_desc', label: 'Price: High to Low', value: '-price' }
      ]
    },
    {
      id: 'categories',
      title: 'Categories',
      type: 'checkbox-multi',
      options: [
        { id: 'cat_electronics', label: 'Electronics', value: 'electronics' },
        { id: 'cat_clothing', label: 'Clothing', value: 'clothing' },
        { id: 'cat_home', label: 'Home & Kitchen', value: 'home' }
      ]
    },
    {
      id: 'inStockOnly',
      title: 'Availability',
      type: 'checkbox-boolean'
    }
  ];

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

  public onRadioChange(groupId: string, value: string): void {
    this.filterValues.update((current) => ({
      ...current,
      [groupId]: value
    }));
    this.filtersChanged.emit(this.filterValues());
  }

  public onMultiCheckboxChange(groupId: string, value: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;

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
    this.filtersChanged.emit(this.filterValues());
  }

  public onBooleanCheckboxChange(groupId: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;

    this.filterValues.update((current) => ({
      ...current,
      [groupId]: isChecked
    }));
    this.filtersChanged.emit(this.filterValues());
  }

  public isRadioSelected(groupId: string, value: string): boolean {
    return this.filterValues()[groupId] === value;
  }

  public isCheckboxSelected(groupId: string, value: string): boolean {
    const list = this.filterValues()[groupId];
    return Array.isArray(list) && list.includes(value);
  }

  public isBooleanChecked(groupId: string): boolean {
    return Boolean(this.filterValues()[groupId]);
  }

  public resetFilters(): void {
    this.filterValues.set({
      sortBy: '-created_at',
      categories: [],
      inStockOnly: false
    });
    this.filtersChanged.emit(this.filterValues());
  }
}