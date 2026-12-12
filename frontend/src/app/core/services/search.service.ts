import { Injectable, signal } from '@angular/core';

export type FilterType = Record<string, boolean>;

@Injectable({
  providedIn: 'root'
})
export class SearchService {
  public searchTerm = signal<string>('');
  public filters = signal<FilterType[] | null>(null);


  public updateSearch(term: string): void {
    this.searchTerm.set(term.trim());
  }

  public updateFilters(selected: FilterType[] | null) {
    this.filters.set(selected);
  }

  public clearSearch(): void {
    this.searchTerm.set('');
  }

  public clearFilters(): void {
    this.filters.set(null);
  }
}