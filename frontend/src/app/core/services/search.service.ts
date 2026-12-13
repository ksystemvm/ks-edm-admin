import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class SearchService {
  public searchTerm = signal<string>('');

  public updateSearch(term: string): void {
    this.searchTerm.set(term.trim());
  }

  public clearSearch(): void {
    this.searchTerm.set('');
  }

}